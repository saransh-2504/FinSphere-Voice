import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  AgentActionType,
  AgentSuggestionStatus,
  PermissionType,
  TransactionStatus,
  TransactionType,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AgentPermissionService } from './agent-permission.service';
import { SuggestionDecision } from './dto/decide-suggestion.dto';
import { serializeBigInts, subtractMinor } from '../../common/money/money.util';

/**
 * Generates read-only suggestions from authorized ledger monitoring
 * (PRD section 11.1/11.2). The agent NEVER posts a financial transaction or
 * sends a message on its own - every suggestion sits in PENDING state until
 * a human explicitly approves it (Level 1/2/3 autonomy per section 11.4).
 */
@Injectable()
export class AgentSuggestionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly permissionService: AgentPermissionService,
  ) {}

  async listSuggestions(workspaceId: string, status?: AgentSuggestionStatus) {
    const suggestions = await this.prisma.agentSuggestion.findMany({
      where: { workspaceId, ...(status ? { status } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return serializeBigInts(suggestions);
  }

  /**
   * Scans authorized workspaces for overdue customer balances and proposes
   * (but never sends) a reminder draft. Requires BACKGROUND_MONITORING
   * permission to be explicitly GRANTED for the acting user; otherwise this
   * is a no-op (permission revocation must immediately stop monitoring).
   */
  async generateOverdueReminderSuggestions(workspaceId: string, userId: string) {
    const monitoringGranted = await this.permissionService.isGranted(
      workspaceId,
      userId,
      PermissionType.BACKGROUND_MONITORING,
    );
    if (!monitoringGranted) {
      return { generated: 0, reason: 'Background monitoring permission not granted.' };
    }

    const customers = await this.prisma.customer.findMany({
      where: { workspaceId, deletedAt: null, dueDate: { lt: new Date() } },
    });

    let generated = 0;
    for (const customer of customers) {
      const transactions = await this.prisma.transaction.findMany({
        where: {
          workspaceId,
          customerId: customer.id,
          status: TransactionStatus.POSTED,
          type: { in: [TransactionType.CREDIT_GIVEN, TransactionType.REPAYMENT_RECEIVED] },
        },
      });

      let balance = customer.openingBalanceMinor;
      for (const txn of transactions) {
        balance =
          txn.type === TransactionType.CREDIT_GIVEN
            ? balance + txn.amountMinor
            : subtractMinor(balance, txn.amountMinor);
      }

      if (balance <= 0n) continue;

      const alreadySuggested = await this.prisma.agentSuggestion.findFirst({
        where: {
          workspaceId,
          relatedCustomerId: customer.id,
          type: AgentActionType.OVERDUE_REMINDER,
          status: AgentSuggestionStatus.PENDING,
        },
      });
      if (alreadySuggested) continue;

      await this.prisma.agentSuggestion.create({
        data: {
          workspaceId,
          type: AgentActionType.OVERDUE_REMINDER,
          status: AgentSuggestionStatus.PENDING,
          title: `Overdue payment: ${customer.name}`,
          explanation: `${customer.name}'s payment appears overdue based on the recorded due date and ledger history. Would you like to review and send a reminder?`,
          payload: { customerId: customer.id, outstandingMinor: balance.toString() },
          relatedCustomerId: customer.id,
        },
      });
      generated += 1;
    }

    return { generated };
  }

  async decideSuggestion(
    workspaceId: string,
    userId: string,
    suggestionId: string,
    decision: SuggestionDecision,
  ) {
    const suggestion = await this.prisma.agentSuggestion.findFirst({
      where: { id: suggestionId, workspaceId },
    });
    if (!suggestion) {
      throw new NotFoundException('Suggestion not found.');
    }
    if (suggestion.status !== AgentSuggestionStatus.PENDING) {
      throw new BadRequestException('This suggestion has already been decided.');
    }

    const newStatus =
      decision === SuggestionDecision.APPROVE
        ? AgentSuggestionStatus.APPROVED
        : AgentSuggestionStatus.REJECTED;

    const updated = await this.prisma.agentSuggestion.update({
      where: { id: suggestionId },
      data: { status: newStatus, decidedById: userId, decidedAt: new Date() },
    });

    await this.prisma.agentAction.create({
      data: {
        workspaceId,
        suggestionId,
        type: suggestion.type,
        resultStatus: decision === SuggestionDecision.APPROVE ? 'completed' : 'rejected_by_user',
        approvedById: decision === SuggestionDecision.APPROVE ? userId : null,
        detail: { decision },
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'AGENT',
      action: `agent.suggestion_${decision.toLowerCase()}d`,
      entityType: 'AgentSuggestion',
      entityId: suggestionId,
    });

    return serializeBigInts(updated);
  }

  async listActions(workspaceId: string) {
    return this.prisma.agentAction.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
