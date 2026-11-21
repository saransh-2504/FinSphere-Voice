import { Injectable } from '@nestjs/common';
import { TransactionStatus, TransactionType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { addMinor, subtractMinor } from '../../common/money/money.util';

export interface DashboardOverview {
  hasAnyActivity: boolean;
  totalIncomeMinor: string;
  totalExpenseMinor: string;
  netCashMovementMinor: string;
  outstandingCustomerCreditMinor: string;
  paymentsReceivedMinor: string;
  pendingCollectionsMinor: string;
  message?: string;
}

const INCOME_TYPES: TransactionType[] = [TransactionType.SALE, TransactionType.INCOME];
const EXPENSE_TYPES: TransactionType[] = [TransactionType.EXPENSE, TransactionType.PURCHASE];

/**
 * PRD section 10: "The dashboard must present genuine financial information
 * from the authenticated workspace... If a user has not entered
 * transactions, show [an honest empty-state message]. Do not show example
 * graphs, sample balances or imaginary activity." Every figure here is
 * computed directly from Transaction rows - never fabricated.
 */
@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardOverview(
    workspaceId: string,
    range?: { from?: Date; to?: Date },
  ): Promise<DashboardOverview> {
    const whereClause = {
      workspaceId,
      status: TransactionStatus.POSTED,
      ...(range?.from || range?.to
        ? {
            transactionDate: {
              ...(range.from ? { gte: range.from } : {}),
              ...(range.to ? { lte: range.to } : {}),
            },
          }
        : {}),
    };

    const transactions = await this.prisma.transaction.findMany({
      where: whereClause,
      select: { type: true, amountMinor: true },
    });

    if (transactions.length === 0) {
      return {
        hasAnyActivity: false,
        totalIncomeMinor: '0',
        totalExpenseMinor: '0',
        netCashMovementMinor: '0',
        outstandingCustomerCreditMinor: '0',
        paymentsReceivedMinor: '0',
        pendingCollectionsMinor: '0',
        message: 'Your financial overview will appear here once you record your first transaction.',
      };
    }

    let totalIncome = 0n;
    let totalExpense = 0n;
    let creditIssued = 0n;
    let repaymentsReceived = 0n;

    for (const txn of transactions) {
      if (INCOME_TYPES.includes(txn.type)) totalIncome = addMinor(totalIncome, txn.amountMinor);
      if (EXPENSE_TYPES.includes(txn.type)) totalExpense = addMinor(totalExpense, txn.amountMinor);
      if (txn.type === TransactionType.CREDIT_GIVEN)
        creditIssued = addMinor(creditIssued, txn.amountMinor);
      if (
        txn.type === TransactionType.REPAYMENT_RECEIVED ||
        txn.type === TransactionType.CUSTOMER_PAYMENT
      ) {
        repaymentsReceived = addMinor(repaymentsReceived, txn.amountMinor);
      }
    }

    const outstanding = subtractMinor(creditIssued, repaymentsReceived);

    return {
      hasAnyActivity: true,
      totalIncomeMinor: totalIncome.toString(),
      totalExpenseMinor: totalExpense.toString(),
      netCashMovementMinor: subtractMinor(totalIncome, totalExpense).toString(),
      outstandingCustomerCreditMinor: outstanding.toString(),
      paymentsReceivedMinor: repaymentsReceived.toString(),
      pendingCollectionsMinor: outstanding > 0n ? outstanding.toString() : '0',
    };
  }

  async getCategoryBreakdown(workspaceId: string, kind: 'income' | 'expense') {
    const types = kind === 'income' ? INCOME_TYPES : EXPENSE_TYPES;
    const transactions = await this.prisma.transaction.findMany({
      where: { workspaceId, status: TransactionStatus.POSTED, type: { in: types } },
      include: { category: true },
    });

    const byCategory = new Map<string, bigint>();
    for (const txn of transactions) {
      const label = txn.category?.name ?? 'Uncategorized';
      byCategory.set(label, addMinor(byCategory.get(label) ?? 0n, txn.amountMinor));
    }

    return Array.from(byCategory.entries()).map(([category, amountMinor]) => ({
      category,
      amountMinor: amountMinor.toString(),
    }));
  }

  async getCustomerWiseOutstanding(workspaceId: string) {
    const customers = await this.prisma.customer.findMany({
      where: { workspaceId, deletedAt: null },
    });

    const results = [];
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
            ? addMinor(balance, txn.amountMinor)
            : subtractMinor(balance, txn.amountMinor);
      }

      if (balance !== 0n) {
        results.push({
          customerId: customer.id,
          name: customer.name,
          outstandingMinor: balance.toString(),
        });
      }
    }

    return results.sort((a, b) =>
      BigInt(b.outstandingMinor) > BigInt(a.outstandingMinor) ? 1 : -1,
    );
  }
}
