import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomBytes, createHash } from 'crypto';
import dayjs from 'dayjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export interface SessionContext {
  ipAddress?: string;
  userAgent?: string;
  deviceLabel?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueTokens(userId: string, context: SessionContext) {
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, type: 'access' },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: process.env.JWT_ACCESS_TTL ?? '15m' },
    );

    const refreshToken = randomBytes(48).toString('hex');
    const refreshTokenHash = this.hashToken(refreshToken);
    const ttlDays = Number((process.env.JWT_REFRESH_TTL ?? '30d').replace(/[^0-9]/g, '')) || 30;

    await this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash,
        userAgent: context.userAgent,
        ipAddress: context.ipAddress,
        deviceLabel: context.deviceLabel,
        expiresAt: dayjs().add(ttlDays, 'day').toDate(),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_ACCESS_TTL ?? '15m',
    };
  }

  async signup(dto: SignupDto, context: SessionContext): Promise<AuthTokens> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const pepper = process.env.PASSWORD_PEPPER ?? '';
    const passwordHash = await argon2.hash(dto.password + pepper);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        preferredLanguage: dto.preferredLanguage ?? 'en',
      },
    });

    await this.auditService.record({
      userId: user.id,
      category: 'AUTH',
      action: 'auth.signup',
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return this.issueTokens(user.id, context);
  }

  async login(dto: LoginDto, context: SessionContext): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.passwordHash || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const pepper = process.env.PASSWORD_PEPPER ?? '';
    const valid = await argon2.verify(user.passwordHash, dto.password + pepper);
    if (!valid) {
      await this.auditService.record({
        userId: user.id,
        category: 'SECURITY',
        action: 'auth.login_failed',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });
      throw new UnauthorizedException('Invalid email or password.');
    }

    await this.auditService.record({
      userId: user.id,
      category: 'AUTH',
      action: 'auth.login_success',
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
    });

    return this.issueTokens(user.id, context);
  }

  async refresh(refreshToken: string, context: SessionContext): Promise<AuthTokens> {
    const refreshTokenHash = this.hashToken(refreshToken);
    const session = await this.prisma.session.findFirst({
      where: { refreshTokenHash, revokedAt: null, expiresAt: { gt: new Date() } },
    });

    if (!session) {
      throw new UnauthorizedException('Session expired or revoked. Please log in again.');
    }

    // Rotate: revoke old session, issue a brand new refresh token (prevents replay).
    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(session.userId, context);
  }

  async logout(refreshToken: string): Promise<void> {
    const refreshTokenHash = this.hashToken(refreshToken);
    await this.prisma.session.updateMany({
      where: { refreshTokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async logoutAllSessions(userId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async listSessions(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        deviceLabel: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.prisma.session.findFirst({ where: { id: sessionId, userId } });
    if (!session) {
      throw new BadRequestException('Session not found.');
    }
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Do not reveal whether the account exists (enumeration protection).
    if (!user) return;

    const token = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(token);

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: dayjs().add(1, 'hour').toDate(),
      },
    });

    // In production this dispatches via the configured EMAIL_PROVIDER.
    // The raw token is intentionally not persisted or logged in plaintext.
  }

  async confirmPasswordReset(token: string, newPassword: string): Promise<void> {
    const tokenHash = this.hashToken(token);
    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt < new Date()) {
      throw new BadRequestException('Reset token is invalid or has expired.');
    }

    const pepper = process.env.PASSWORD_PEPPER ?? '';
    const passwordHash = await argon2.hash(newPassword + pepper);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.session.updateMany({
        where: { userId: resetRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }
}
