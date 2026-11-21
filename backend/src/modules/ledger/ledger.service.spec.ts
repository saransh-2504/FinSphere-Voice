import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TransactionStatus, TransactionType } from '@prisma/client';
import { LedgerService } from './ledger.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

/**
 * Financial correctness tests (PRD section 19.4). These exercise the ledger
 * engine's balance math, idempotency and reversal/correction behaviour
 * against a fully mocked Prisma layer so they run deterministically without
 * a live database.
 */
describe('LedgerService - financial correctness', () => {
  let service: LedgerService;
  let prisma: {
    transaction: Record<string, jest.Mock>;
    customer: Record<string, jest.Mock>;
    supplier: Record<string, jest.Mock>;
    category: Record<string, jest.Mock>;
    ledgerEntry: Record<string, jest.Mock>;
    $transaction: jest.Mock;
  };
  let auditService: { record: jest.Mock };

  const workspaceId = 'ws-1';
  const userId = 'user-1';
  const customerId = 'cust-1';

  beforeEach(async () => {
    prisma = {
      transaction: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      customer: { findFirst: jest.fn() },
      supplier: { findFirst: jest.fn() },
      category: { findFirst: jest.fn() },
      ledgerEntry: { createMany: jest.fn(), findMany: jest.fn() },
      $transaction: jest.fn(async (cb) => cb(prisma)),
    };
    auditService = { record: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        LedgerService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    service = moduleRef.get(LedgerService);
  });

  it('rejects a zero or negative transaction amount', async () => {
    await expect(
      service.createTransaction(workspaceId, userId, {
        type: TransactionType.CREDIT_GIVEN,
        amount: '0',
        transactionDate: new Date().toISOString(),
        idempotencyKey: 'key-1',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns the same transaction for a duplicate idempotency key (no double posting)', async () => {
    const existing = {
      id: 'txn-existing',
      workspaceId,
      amountMinor: 50000n,
      status: TransactionStatus.POSTED,
    };
    prisma.transaction.findUnique.mockResolvedValueOnce(existing);

    const result = await service.createTransaction(workspaceId, userId, {
      type: TransactionType.CREDIT_GIVEN,
      amount: '500',
      transactionDate: new Date().toISOString(),
      idempotencyKey: 'dup-key',
    });

    expect(result).toEqual(expect.objectContaining({ id: 'txn-existing' }));
    expect(prisma.transaction.create).not.toHaveBeenCalled();
  });

  it('rejects a customer id that does not belong to the workspace', async () => {
    prisma.transaction.findUnique.mockResolvedValueOnce(null);
    prisma.customer.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.createTransaction(workspaceId, userId, {
        type: TransactionType.CREDIT_GIVEN,
        amount: '500',
        customerId: 'foreign-customer',
        transactionDate: new Date().toISOString(),
        idempotencyKey: 'key-2',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('computes outstanding balance as opening + credit - repayments (PRD 7.5 example)', async () => {
    prisma.customer.findFirst.mockResolvedValueOnce({
      id: customerId,
      workspaceId,
      openingBalanceMinor: 100000n, // 1000.00
    });
    prisma.transaction.findMany.mockResolvedValueOnce([
      { type: TransactionType.CREDIT_GIVEN, amountMinor: 50000n }, // +500.00
      { type: TransactionType.REPAYMENT_RECEIVED, amountMinor: 30000n }, // -300.00
    ]);

    const balance = await service.getCustomerOutstandingBalance(workspaceId, customerId);
    // 1000 + 500 - 300 = 1200.00 -> stored as 120000 paise
    expect(balance).toBe('120000');
  });

  it('excludes reversed/non-posted transactions from the balance calculation', async () => {
    prisma.customer.findFirst.mockResolvedValueOnce({
      id: customerId,
      workspaceId,
      openingBalanceMinor: 0n,
    });
    // findMany is called with status: POSTED filter; simulate that reversed
    // entries are correctly excluded by the query itself.
    prisma.transaction.findMany.mockResolvedValueOnce([
      { type: TransactionType.CREDIT_GIVEN, amountMinor: 50000n },
    ]);

    const balance = await service.getCustomerOutstandingBalance(workspaceId, customerId);
    expect(balance).toBe('50000');
    expect(prisma.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: TransactionStatus.POSTED }),
      }),
    );
  });

  it('throws NotFoundException when the customer does not exist in the workspace', async () => {
    prisma.customer.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.getCustomerOutstandingBalance(workspaceId, 'missing-customer'),
    ).rejects.toThrow(NotFoundException);
  });
});
