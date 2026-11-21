import { Test } from '@nestjs/testing';
import { InvoicesService } from './invoices.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

describe('InvoicesService - total calculation (PRD 9.3 backend calculates totals)', () => {
  let service: InvoicesService;
  let prisma: {
    customer: { findFirst: jest.Mock };
    invoice: { count: jest.Mock; create: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      customer: { findFirst: jest.fn() },
      invoice: {
        count: jest.fn().mockResolvedValue(0),
        create: jest
          .fn()
          .mockImplementation(({ data }) => Promise.resolve({ id: 'inv-1', ...data })),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        InvoicesService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(InvoicesService);
  });

  it('calculates subtotal, tax and total exactly for a single line item with 18% GST', async () => {
    const result = await service.createDraft('ws-1', 'user-1', {
      items: [{ description: 'Widget', quantity: 2, unitPrice: '100.00', taxRatePercent: 18 }],
    });

    // 2 * 100.00 = 200.00 subtotal; 18% tax = 36.00; total = 236.00
    expect(result.subtotalMinor).toBe('20000');
    expect(result.taxMinor).toBe('3600');
    expect(result.totalMinor).toBe('23600');
  });

  it('sums totals across multiple line items correctly', async () => {
    const result = await service.createDraft('ws-1', 'user-1', {
      items: [
        { description: 'Item A', quantity: 1, unitPrice: '50.00' },
        { description: 'Item B', quantity: 3, unitPrice: '25.50' },
      ],
    });

    // 50.00 + (3 * 25.50 = 76.50) = 126.50, no tax specified
    expect(result.subtotalMinor).toBe('12650');
    expect(result.taxMinor).toBe('0');
    expect(result.totalMinor).toBe('12650');
  });
});
