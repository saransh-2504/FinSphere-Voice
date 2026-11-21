import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TransactionStatus, TransactionType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { CorrectTransactionDto } from './dto/correct-transaction.dto';
import {
  addMinor,
  serializeBigInts,
  subtractMinor,
  toMinorUnits,
} from '../../common/money/money.util';

/** Transaction types that increase a customer's outstanding receivable. */
const CUSTOMER_DEBIT_TYPES: TransactionType[] = [TransactionType.CREDIT_GIVEN];
/** Transaction types that decrease a customer's outstanding receivable. */
const CUSTOMER_CREDIT_TYPES: TransactionType[] = [
  TransactionType.REPAYMENT_RECEIVED,
  TransactionType.CUSTOMER_PAYMENT,
];

@Injectable()
export class LedgerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Posts a financial transaction atomically. Enforces:
   * - workspace-scoped customer/supplier/category ownership (tenant isolation)
   * - idempotency (duplicate requests with the same key return the same result)
   * - exact BigInt monetary arithmetic
   * - an audit event referencing the created transaction
   */
  async createTransaction(workspaceId: string, userId: string, dto: CreateTransactionDto) {
    const amountMinor = toMinorUnits(dto.amount, dto.currency ?? 'INR');
    if (amountMinor <= 0n) {
      throw new BadRequestException('Transaction amount must be greater than zero.');
    }

    const existing = await this.prisma.transaction.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existing) {
      if (existing.workspaceId !== workspaceId) {
        throw new ConflictException('Idempotency key conflict across workspaces.');
      }
      return serializeBigInts(existing);
    }

    if (dto.customerId) {
      const customer = await this.prisma.customer.findFirst({
        where: { id: dto.customerId, workspaceId, deletedAt: null },
      });
      if (!customer) {
        throw new BadRequestException('Customer does not belong to this workspace.');
      }
    }

    if (dto.supplierId) {
      const supplier = await this.prisma.supplier.findFirst({
        where: { id: dto.supplierId, workspaceId, deletedAt: null },
      });
      if (!supplier) {
        throw new BadRequestException('Supplier does not belong to this workspace.');
      }
    }

    if (dto.categoryId) {
      const category = await this.prisma.category.findFirst({
        where: { id: dto.categoryId, workspaceId },
      });
      if (!category) {
        throw new BadRequestException('Category does not belong to this workspace.');
      }
    }

    const accountLabel = this.resolveAccountLabel(dto.type, dto.categoryId);

    const transaction = await this.prisma.$transaction(async (tx) => {
      const created = await tx.transaction.create({
        data: {
          workspaceId,
          type: dto.type,
          status: TransactionStatus.POSTED,
          amountMinor,
          currency: dto.currency ?? 'INR',
          customerId: dto.customerId,
          supplierId: dto.supplierId,
          categoryId: dto.categoryId,
          paymentMethod: dto.paymentMethod,
          transactionDate: new Date(dto.transactionDate),
          source: dto.source ?? 'MANUAL',
          createdById: userId,
          note: dto.note,
          idempotencyKey: dto.idempotencyKey,
          voiceSessionId: dto.voiceSessionId,
        },
      });

      await tx.ledgerEntry.createMany({
        data: [
          {
            transactionId: created.id,
            workspaceId,
            direction: 'debit',
            amountMinor,
            accountLabel: accountLabel.debit,
          },
          {
            transactionId: created.id,
            workspaceId,
            direction: 'credit',
            amountMinor,
            accountLabel: accountLabel.credit,
          },
        ],
      });

      return created;
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'TRANSACTION',
      action: 'transaction.created',
      entityType: 'Transaction',
      entityId: transaction.id,
      transactionId: transaction.id,
      after: serializeBigInts(transaction) as unknown as Prisma.InputJsonValue,
    });

    return serializeBigInts(transaction);
  }

  private resolveAccountLabel(type: TransactionType, categoryId?: string) {
    switch (type) {
      case TransactionType.CREDIT_GIVEN:
        return { debit: 'customer_receivable', credit: 'cash' };
      case TransactionType.REPAYMENT_RECEIVED:
      case TransactionType.CUSTOMER_PAYMENT:
        return { debit: 'cash', credit: 'customer_receivable' };
      case TransactionType.SALE:
      case TransactionType.INCOME:
        return { debit: 'cash', credit: categoryId ? `income:${categoryId}` : 'income' };
      case TransactionType.EXPENSE:
      case TransactionType.PURCHASE:
        return { debit: categoryId ? `expense:${categoryId}` : 'expense', credit: 'cash' };
      case TransactionType.SUPPLIER_PAYMENT:
        return { debit: 'supplier_payable', credit: 'cash' };
      default:
        return { debit: 'cash', credit: 'adjustment' };
    }
  }

  /**
   * Reverses a posted transaction: creates a linked REVERSAL transaction for
   * the same amount in the opposite ledger direction, and marks the original
   * as REVERSED. The original row is never deleted (full audit history).
   */
  async reverseTransaction(
    workspaceId: string,
    userId: string,
    transactionId: string,
    reason?: string,
  ) {
    const original = await this.prisma.transaction.findFirst({
      where: { id: transactionId, workspaceId },
    });
    if (!original) {
      throw new NotFoundException('Transaction not found.');
    }
    if (original.status !== TransactionStatus.POSTED) {
      throw new BadRequestException('Only posted transactions can be reversed.');
    }

    const reversal = await this.prisma.$transaction(async (tx) => {
      const reversalTxn = await tx.transaction.create({
        data: {
          workspaceId,
          type: TransactionType.REVERSAL,
          status: TransactionStatus.POSTED,
          amountMinor: original.amountMinor,
          currency: original.currency,
          customerId: original.customerId,
          supplierId: original.supplierId,
          categoryId: original.categoryId,
          paymentMethod: original.paymentMethod,
          transactionDate: new Date(),
          source: 'MANUAL',
          createdById: userId,
          note: reason ?? `Reversal of transaction ${original.id}`,
          idempotencyKey: `reversal:${original.id}`,
          reversesTxnId: original.id,
        },
      });

      const originalEntries = await tx.ledgerEntry.findMany({
        where: { transactionId: original.id },
      });
      await tx.ledgerEntry.createMany({
        data: originalEntries.map((entry) => ({
          transactionId: reversalTxn.id,
          workspaceId,
          direction: entry.direction === 'debit' ? 'credit' : 'debit',
          amountMinor: entry.amountMinor,
          accountLabel: entry.accountLabel,
        })),
      });

      await tx.transaction.update({
        where: { id: original.id },
        data: { status: TransactionStatus.REVERSED },
      });

      return reversalTxn;
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'TRANSACTION',
      action: 'transaction.reversed',
      entityType: 'Transaction',
      entityId: original.id,
      transactionId: original.id,
      before: serializeBigInts(original) as unknown as Prisma.InputJsonValue,
      after: serializeBigInts(reversal) as unknown as Prisma.InputJsonValue,
    });

    return serializeBigInts(reversal);
  }

  /**
   * Correction workflow (PRD 7.3 Scenario C): reverses the original
   * transaction, then posts a brand-new transaction with the corrected
   * amount. Both the reversal and the correction are fully audited and the
   * original transaction is preserved for history.
   */
  async correctTransaction(
    workspaceId: string,
    userId: string,
    transactionId: string,
    dto: CorrectTransactionDto,
  ) {
    const original = await this.prisma.transaction.findFirst({
      where: { id: transactionId, workspaceId },
    });
    if (!original) {
      throw new NotFoundException('Transaction not found.');
    }

    const existingCorrection = await this.prisma.transaction.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existingCorrection) {
      return serializeBigInts(existingCorrection);
    }

    await this.reverseTransaction(workspaceId, userId, transactionId, dto.reason ?? 'Correction');

    const corrected = await this.createTransaction(workspaceId, userId, {
      type: original.type,
      amount: dto.correctedAmount,
      currency: original.currency,
      customerId: original.customerId ?? undefined,
      supplierId: original.supplierId ?? undefined,
      categoryId: original.categoryId ?? undefined,
      paymentMethod: original.paymentMethod,
      transactionDate: original.transactionDate.toISOString(),
      source: original.source,
      note: `Correction of transaction ${original.id}: ${dto.reason ?? 'amount corrected'}`,
      idempotencyKey: dto.idempotencyKey,
    });

    return corrected;
  }

  /**
   * Outstanding = Opening Balance + Credit Issued - Repayments Received
   * (PRD 7.5). Only POSTED transactions contribute; REVERSED/VOIDED/DRAFT
   * are excluded.
   */
  async getCustomerOutstandingBalance(workspaceId: string, customerId: string): Promise<string> {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, workspaceId },
    });
    if (!customer) {
      throw new NotFoundException('Customer not found.');
    }

    const postedTransactions = await this.prisma.transaction.findMany({
      where: {
        workspaceId,
        customerId,
        status: TransactionStatus.POSTED,
        type: { in: [...CUSTOMER_DEBIT_TYPES, ...CUSTOMER_CREDIT_TYPES] },
      },
      select: { type: true, amountMinor: true },
    });

    let balance = customer.openingBalanceMinor;
    for (const txn of postedTransactions) {
      if (CUSTOMER_DEBIT_TYPES.includes(txn.type)) {
        balance = addMinor(balance, txn.amountMinor);
      } else if (CUSTOMER_CREDIT_TYPES.includes(txn.type)) {
        balance = subtractMinor(balance, txn.amountMinor);
      }
    }

    return balance.toString();
  }

  async listTransactions(
    workspaceId: string,
    filters: { from?: Date; to?: Date; customerId?: string; type?: TransactionType },
  ) {
    const transactions = await this.prisma.transaction.findMany({
      where: {
        workspaceId,
        ...(filters.from || filters.to
          ? {
              transactionDate: {
                ...(filters.from ? { gte: filters.from } : {}),
                ...(filters.to ? { lte: filters.to } : {}),
              },
            }
          : {}),
        ...(filters.customerId ? { customerId: filters.customerId } : {}),
        ...(filters.type ? { type: filters.type } : {}),
      },
      orderBy: { transactionDate: 'desc' },
      include: { customer: true, supplier: true, category: true },
    });

    return serializeBigInts(transactions);
  }

  async getTransaction(workspaceId: string, transactionId: string) {
    const transaction = await this.prisma.transaction.findFirst({
      where: { id: transactionId, workspaceId },
      include: { customer: true, supplier: true, category: true, ledgerEntries: true },
    });
    if (!transaction) {
      throw new NotFoundException('Transaction not found.');
    }
    return serializeBigInts(transaction);
  }
}
