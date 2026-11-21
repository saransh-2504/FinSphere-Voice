import { Injectable } from '@nestjs/common';
import { AuditEventCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface RecordAuditEventInput {
  workspaceId?: string;
  userId?: string;
  category: AuditEventCategory;
  action: string;
  entityType?: string;
  entityId?: string;
  transactionId?: string;
  ipAddress?: string;
  userAgent?: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
}

/**
 * Append-only audit trail service. PRD section 15.2/18: every financial
 * mutation, permission change and security-relevant event must be logged
 * with enough detail to reconstruct what happened, without ever storing
 * full sensitive payloads unnecessarily (section 18 "Financial privacy").
 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordAuditEventInput) {
    return this.prisma.auditEvent.create({
      data: {
        workspaceId: input.workspaceId,
        userId: input.userId,
        category: input.category,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        transactionId: input.transactionId,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        before: input.before,
        after: input.after,
      },
    });
  }

  async listForWorkspace(workspaceId: string, take = 50, cursor?: string) {
    return this.prisma.auditEvent.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
  }
}
