import { Test } from '@nestjs/testing';
import { TransactionType, TransactionStatus } from '@prisma/client';
import { InsightsService } from './insights.service';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * PRD section 10 "Important calculation rules" / "Empty dashboard": zero
 * demo data, honest empty states, and correct separation of income vs
 * expense vs outstanding credit.
 */
describe('InsightsService', () => {
  let service: InsightsService;
  let prisma: { transaction: { findMany: jest.Mock } };

  beforeEach(async () => {
    prisma = { transaction: { findMany: jest.fn() } };
    const moduleRef = await Test.createTestingModule({
      providers: [InsightsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(InsightsService);
  });

  it('returns an honest empty state with zero fabricated figures when there is no activity', async () => {
    prisma.transaction.findMany.mockResolvedValueOnce([]);

    const overview = await service.getDashboardOverview('ws-1');

    expect(overview.hasAnyActivity).toBe(false);
    expect(overview.totalIncomeMinor).toBe('0');
    expect(overview.message).toContain('will appear here once you record your first transaction');
  });

  it('computes income, expense and outstanding credit correctly from real transactions', async () => {
    prisma.transaction.findMany.mockResolvedValueOnce([
      { type: TransactionType.SALE, amountMinor: 500000n },
      { type: TransactionType.EXPENSE, amountMinor: 100000n },
      { type: TransactionType.CREDIT_GIVEN, amountMinor: 200000n },
      { type: TransactionType.REPAYMENT_RECEIVED, amountMinor: 50000n },
    ]);

    const overview = await service.getDashboardOverview('ws-1');

    expect(overview.hasAnyActivity).toBe(true);
    expect(overview.totalIncomeMinor).toBe('500000');
    expect(overview.totalExpenseMinor).toBe('100000');
    expect(overview.netCashMovementMinor).toBe('400000');
    expect(overview.outstandingCustomerCreditMinor).toBe('150000');
    expect(prisma.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: TransactionStatus.POSTED }),
      }),
    );
  });
});
