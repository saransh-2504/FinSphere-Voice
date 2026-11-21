import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { LedgerService } from '../ledger/ledger.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { toMinorUnits, serializeBigInts } from '../../common/money/money.util';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly ledgerService: LedgerService,
  ) {}

  async create(workspaceId: string, userId: string, dto: CreateCustomerDto) {
    const customer = await this.prisma.customer.create({
      data: {
        workspaceId,
        name: dto.name,
        phone: dto.phone,
        notes: dto.notes,
        openingBalanceMinor: dto.openingBalance ? toMinorUnits(dto.openingBalance) : 0n,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'CUSTOMER',
      action: 'customer.created',
      entityType: 'Customer',
      entityId: customer.id,
    });

    return serializeBigInts(customer);
  }

  async list(workspaceId: string) {
    const customers = await this.prisma.customer.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { name: 'asc' },
    });

    const withBalances = await Promise.all(
      customers.map(async (customer) => {
        const outstanding = await this.ledgerService.getCustomerOutstandingBalance(
          workspaceId,
          customer.id,
        );
        return serializeBigInts({ ...customer, outstandingBalanceMinor: outstanding });
      }),
    );

    return withBalances;
  }

  async getById(workspaceId: string, customerId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, workspaceId, deletedAt: null },
    });
    if (!customer) {
      throw new NotFoundException('Customer not found.');
    }
    const outstanding = await this.ledgerService.getCustomerOutstandingBalance(
      workspaceId,
      customerId,
    );
    return serializeBigInts({ ...customer, outstandingBalanceMinor: outstanding });
  }

  async update(workspaceId: string, userId: string, customerId: string, dto: UpdateCustomerDto) {
    const existing = await this.prisma.customer.findFirst({
      where: { id: customerId, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Customer not found.');
    }

    const updated = await this.prisma.customer.update({
      where: { id: customerId },
      data: {
        name: dto.name,
        phone: dto.phone,
        notes: dto.notes,
        openingBalanceMinor: dto.openingBalance ? toMinorUnits(dto.openingBalance) : undefined,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'CUSTOMER',
      action: 'customer.updated',
      entityType: 'Customer',
      entityId: customerId,
      before: serializeBigInts(existing) as unknown as Prisma.InputJsonValue,
      after: serializeBigInts(updated) as unknown as Prisma.InputJsonValue,
    });

    return serializeBigInts(updated);
  }

  async softDelete(workspaceId: string, userId: string, customerId: string) {
    const existing = await this.prisma.customer.findFirst({
      where: { id: customerId, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Customer not found.');
    }

    await this.prisma.customer.update({
      where: { id: customerId },
      data: { deletedAt: new Date() },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'CUSTOMER',
      action: 'customer.deleted',
      entityType: 'Customer',
      entityId: customerId,
    });

    return { deleted: true };
  }

  async getStatement(workspaceId: string, customerId: string) {
    const customer = await this.getById(workspaceId, customerId);
    const transactions = await this.prisma.transaction.findMany({
      where: { workspaceId, customerId, status: { in: ['POSTED', 'REVERSED'] } },
      orderBy: { transactionDate: 'asc' },
    });
    return { customer, transactions: serializeBigInts(transactions) };
  }
}
