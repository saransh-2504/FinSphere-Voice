import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { WorkspaceType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateFamilyMemberDto } from './dto/create-family-member.dto';
import { serializeBigInts, toMinorUnits } from '../../common/money/money.util';

/**
 * PRD section 12 "Family finance management": family data has its own
 * model, permissions and records, and must NEVER mix with business
 * workspace data (section 12.4: "Family and business data must never mix
 * in reports"). Every method here re-validates that the workspace is
 * actually of type FAMILY before reading or writing family-specific data.
 */
@Injectable()
export class FamilyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async assertFamilyWorkspace(workspaceId: string) {
    const workspace = await this.prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace || workspace.type !== WorkspaceType.FAMILY) {
      throw new BadRequestException('This operation is only valid for family workspaces.');
    }
    return workspace;
  }

  async addMember(workspaceId: string, userId: string, dto: CreateFamilyMemberDto) {
    await this.assertFamilyWorkspace(workspaceId);

    const member = await this.prisma.familyMember.create({
      data: {
        workspaceId,
        displayName: dto.displayName,
        userId: dto.userId,
        role: dto.role ?? 'member',
        assignedBudgetMinor: dto.assignedBudget ? toMinorUnits(dto.assignedBudget) : undefined,
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'WORKSPACE',
      action: 'family.member_added',
      entityType: 'FamilyMember',
      entityId: member.id,
    });

    return serializeBigInts(member);
  }

  async listMembers(workspaceId: string) {
    await this.assertFamilyWorkspace(workspaceId);
    const members = await this.prisma.familyMember.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    return serializeBigInts(members);
  }

  async removeMember(workspaceId: string, userId: string, memberId: string) {
    await this.assertFamilyWorkspace(workspaceId);
    const member = await this.prisma.familyMember.findFirst({
      where: { id: memberId, workspaceId, deletedAt: null },
    });
    if (!member) {
      throw new NotFoundException('Family member not found.');
    }

    await this.prisma.familyMember.update({
      where: { id: memberId },
      data: { deletedAt: new Date() },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'WORKSPACE',
      action: 'family.member_removed',
      entityType: 'FamilyMember',
      entityId: memberId,
    });

    return { removed: true };
  }

  /** Household spending summary built strictly from this family workspace's own transactions. */
  async getHouseholdSummary(workspaceId: string) {
    await this.assertFamilyWorkspace(workspaceId);

    const transactions = await this.prisma.transaction.findMany({
      where: { workspaceId, status: 'POSTED' },
      include: { category: true },
    });

    if (transactions.length === 0) {
      return {
        hasAnyActivity: false,
        totalSpendingMinor: '0',
        message: 'Household spending will appear here once a family member records an expense.',
      };
    }

    let totalSpending = 0n;
    const byCategory = new Map<string, bigint>();
    for (const txn of transactions) {
      if (txn.type === 'EXPENSE') {
        totalSpending += txn.amountMinor;
        const label = txn.category?.name ?? 'Other';
        byCategory.set(label, (byCategory.get(label) ?? 0n) + txn.amountMinor);
      }
    }

    return {
      hasAnyActivity: true,
      totalSpendingMinor: totalSpending.toString(),
      categoryBreakdown: Array.from(byCategory.entries()).map(([category, amountMinor]) => ({
        category,
        amountMinor: amountMinor.toString(),
      })),
    };
  }
}
