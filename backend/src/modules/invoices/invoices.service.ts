import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InvoiceStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { addMinor, serializeBigInts, toMinorUnits } from '../../common/money/money.util';

/**
 * PRD section 9.3 "Invoice creation workflow": backend calculates totals
 * (never the AI/LLM); user reviews a draft before finalization. Section 9.2
 * "Extraction rules": the system must never invent item prices, tax rates,
 * etc. - here every price/quantity comes directly from explicit user input.
 */
@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private async nextInvoiceNumber(workspaceId: string): Promise<string> {
    const count = await this.prisma.invoice.count({ where: { workspaceId } });
    const year = new Date().getFullYear();
    return `INV-${year}-${(count + 1).toString().padStart(5, '0')}`;
  }

  async createDraft(workspaceId: string, userId: string, dto: CreateInvoiceDto) {
    if (dto.customerId) {
      const customer = await this.prisma.customer.findFirst({
        where: { id: dto.customerId, workspaceId, deletedAt: null },
      });
      if (!customer) {
        throw new BadRequestException('Customer does not belong to this workspace.');
      }
    }

    let subtotalMinor = 0n;
    let taxMinor = 0n;
    const itemsData = dto.items.map((item) => {
      const unitPriceMinor = toMinorUnits(item.unitPrice);
      const lineSubtotal = unitPriceMinor * BigInt(Math.round(item.quantity * 1000));
      const lineSubtotalRounded = lineSubtotal / 1000n;
      const taxRateBasisPts = Math.round((item.taxRatePercent ?? 0) * 100);
      const lineTax = (lineSubtotalRounded * BigInt(taxRateBasisPts)) / 10000n;
      subtotalMinor = addMinor(subtotalMinor, lineSubtotalRounded);
      taxMinor = addMinor(taxMinor, lineTax);

      return {
        description: item.description,
        quantity: item.quantity,
        unitPriceMinor,
        taxRateBasisPts,
        lineTotalMinor: lineSubtotalRounded + lineTax,
      };
    });

    const invoiceNumber = await this.nextInvoiceNumber(workspaceId);

    const invoice = await this.prisma.invoice.create({
      data: {
        workspaceId,
        customerId: dto.customerId,
        invoiceNumber,
        status: InvoiceStatus.DRAFT,
        subtotalMinor,
        taxMinor,
        totalMinor: addMinor(subtotalMinor, taxMinor),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        notes: dto.notes,
        items: { create: itemsData },
      },
      include: { items: true },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'INVOICE',
      action: 'invoice.draft_created',
      entityType: 'Invoice',
      entityId: invoice.id,
    });

    return serializeBigInts(invoice);
  }

  async finalize(workspaceId: string, userId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findFirst({ where: { id: invoiceId, workspaceId } });
    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }
    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException('Only draft invoices can be finalized.');
    }

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: InvoiceStatus.FINALIZED, issuedDate: new Date() },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'INVOICE',
      action: 'invoice.finalized',
      entityType: 'Invoice',
      entityId: invoiceId,
    });

    return serializeBigInts(updated);
  }

  async list(workspaceId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: { workspaceId },
      include: { items: true, customer: true },
      orderBy: { createdAt: 'desc' },
    });
    return serializeBigInts(invoices);
  }

  async getById(workspaceId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, workspaceId },
      include: { items: true, customer: true },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }
    return serializeBigInts(invoice);
  }
}
