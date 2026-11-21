import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MembershipRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { InviteMemberDto } from './dto/invite-member.dto';

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async createWorkspace(userId: string, dto: CreateWorkspaceDto) {
    const workspace = await this.prisma.$transaction(async (tx) => {
      const createdWorkspace = await tx.workspace.create({
        data: {
          type: dto.type,
          name: dto.name,
          businessDetails: dto.businessDetails as Prisma.InputJsonValue,
          currency: dto.currency ?? 'INR',
          timezone: dto.timezone ?? 'Asia/Kolkata',
        },
      });

      await tx.membership.create({
        data: {
          workspaceId: createdWorkspace.id,
          userId,
          role: MembershipRole.OWNER,
          acceptedAt: new Date(),
        },
      });

      return createdWorkspace;
    });

    await this.auditService.record({
      workspaceId: workspace.id,
      userId,
      category: 'WORKSPACE',
      action: 'workspace.created',
      entityType: 'Workspace',
      entityId: workspace.id,
    });

    return workspace;
  }

  async listForUser(userId: string) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId, revokedAt: null },
      include: { workspace: true },
      orderBy: { createdAt: 'asc' },
    });

    return memberships
      .filter((m) => !m.workspace.deletedAt)
      .map((m) => ({ ...m.workspace, role: m.role }));
  }

  async getWorkspace(userId: string, workspaceId: string) {
    const membership = await this.prisma.membership.findFirst({
      where: { workspaceId, userId, revokedAt: null },
      include: { workspace: true },
    });
    if (!membership || membership.workspace.deletedAt) {
      throw new NotFoundException('Workspace not found.');
    }
    return { ...membership.workspace, role: membership.role };
  }

  async inviteMember(actingUserId: string, workspaceId: string, dto: InviteMemberDto) {
    const actingMembership = await this.prisma.membership.findFirst({
      where: { workspaceId, userId: actingUserId, revokedAt: null },
    });
    if (
      !actingMembership ||
      !([MembershipRole.OWNER, MembershipRole.ADMIN] as MembershipRole[]).includes(
        actingMembership.role,
      )
    ) {
      throw new ForbiddenException('Only workspace owners or admins can invite members.');
    }

    const invitedUser = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!invitedUser) {
      throw new BadRequestException('No FinSphere account exists with this email yet.');
    }

    const existingMembership = await this.prisma.membership.findFirst({
      where: { workspaceId, userId: invitedUser.id },
    });
    if (existingMembership && !existingMembership.revokedAt) {
      throw new BadRequestException('This user is already a member of the workspace.');
    }

    const membership = existingMembership
      ? await this.prisma.membership.update({
          where: { id: existingMembership.id },
          data: {
            revokedAt: null,
            role: dto.role ?? MembershipRole.MEMBER,
            invitedBy: actingUserId,
          },
        })
      : await this.prisma.membership.create({
          data: {
            workspaceId,
            userId: invitedUser.id,
            role: dto.role ?? MembershipRole.MEMBER,
            invitedBy: actingUserId,
          },
        });

    await this.auditService.record({
      workspaceId,
      userId: actingUserId,
      category: 'WORKSPACE',
      action: 'workspace.member_invited',
      entityType: 'Membership',
      entityId: membership.id,
    });

    return membership;
  }

  async removeMember(actingUserId: string, workspaceId: string, membershipId: string) {
    const actingMembership = await this.prisma.membership.findFirst({
      where: { workspaceId, userId: actingUserId, revokedAt: null },
    });
    if (
      !actingMembership ||
      !([MembershipRole.OWNER, MembershipRole.ADMIN] as MembershipRole[]).includes(
        actingMembership.role,
      )
    ) {
      throw new ForbiddenException('Only workspace owners or admins can remove members.');
    }

    const membership = await this.prisma.membership.findFirst({
      where: { id: membershipId, workspaceId },
    });
    if (!membership) {
      throw new NotFoundException('Membership not found.');
    }
    if (membership.role === MembershipRole.OWNER) {
      throw new BadRequestException('Cannot remove the workspace owner.');
    }

    await this.prisma.membership.update({
      where: { id: membershipId },
      data: { revokedAt: new Date() },
    });

    await this.auditService.record({
      workspaceId,
      userId: actingUserId,
      category: 'WORKSPACE',
      action: 'workspace.member_removed',
      entityType: 'Membership',
      entityId: membershipId,
    });

    return { removed: true };
  }

  async listMembers(workspaceId: string) {
    return this.prisma.membership.findMany({
      where: { workspaceId, revokedAt: null },
      include: { user: { select: { id: true, fullName: true, email: true, avatarUrl: true } } },
    });
  }
}
