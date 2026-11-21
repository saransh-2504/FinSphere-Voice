import { Injectable } from '@nestjs/common';
import { AgentAutonomyLevel, PermissionStatus, PermissionType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

/**
 * PRD section 11.3 "Agent permission architecture":
 * "The agent must never assume permission." Every permission starts
 * NOT_REQUESTED/off, must be explicitly granted by the user, and can be
 * revoked at any time. Revocation immediately stops any dependent
 * monitoring/automation (enforced by the AgentMonitoringService checking
 * permission status before every scheduled run).
 */
@Injectable()
export class AgentPermissionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async listPermissions(workspaceId: string, userId: string) {
    const existing = await this.prisma.agentPermission.findMany({
      where: { workspaceId, userId },
    });

    // Ensure every permission type is represented, defaulting to NOT_REQUESTED/off.
    const byType = new Map(existing.map((p) => [p.type, p]));
    return Object.values(PermissionType).map(
      (type) =>
        byType.get(type) ?? {
          id: null,
          workspaceId,
          userId,
          type,
          status: PermissionStatus.NOT_REQUESTED,
          autonomyLevel: AgentAutonomyLevel.LEVEL_0_READ_ONLY,
          grantedAt: null,
          revokedAt: null,
        },
    );
  }

  async grantPermission(workspaceId: string, userId: string, type: PermissionType) {
    const permission = await this.prisma.agentPermission.upsert({
      where: { workspaceId_userId_type: { workspaceId, userId, type } },
      update: { status: PermissionStatus.GRANTED, grantedAt: new Date(), revokedAt: null },
      create: {
        workspaceId,
        userId,
        type,
        status: PermissionStatus.GRANTED,
        grantedAt: new Date(),
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'PERMISSION',
      action: 'agent.permission_granted',
      entityType: 'AgentPermission',
      entityId: permission.id,
      after: { type, status: 'GRANTED' },
    });

    return permission;
  }

  async revokePermission(workspaceId: string, userId: string, type: PermissionType) {
    const permission = await this.prisma.agentPermission.upsert({
      where: { workspaceId_userId_type: { workspaceId, userId, type } },
      update: { status: PermissionStatus.REVOKED, revokedAt: new Date() },
      create: {
        workspaceId,
        userId,
        type,
        status: PermissionStatus.REVOKED,
        revokedAt: new Date(),
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'PERMISSION',
      action: 'agent.permission_revoked',
      entityType: 'AgentPermission',
      entityId: permission.id,
      after: { type, status: 'REVOKED' },
    });

    return permission;
  }

  /** Used by every agent action/job before executing anything (non-negotiable gate). */
  async isGranted(workspaceId: string, userId: string, type: PermissionType): Promise<boolean> {
    const permission = await this.prisma.agentPermission.findUnique({
      where: { workspaceId_userId_type: { workspaceId, userId, type } },
    });
    return permission?.status === PermissionStatus.GRANTED;
  }
}
