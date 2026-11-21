import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { toMinorUnits, serializeBigInts } from '../../common/money/money.util';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(workspaceId: string, userId: string, dto: CreateSupplierDto) {
    const supplier = await this.prisma.supplier.create({
      data: {
        workspaceId,
        name: dto.name,
        phone: dto.phone,
        notes: dto.notes,
        openingBalanceMinor: dto.openingBalance ? toMinorUnits(dto.openingBalance) : 0n,
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'SUPPLIER',
      action: 'supplier.created',
      entityType: 'Supplier',
      entityId: supplier.id,
    });

    return serializeBigInts(supplier);
  }

  async list(workspaceId: string) {
    const suppliers = await this.prisma.supplier.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { name: 'asc' },
    });
    return serializeBigInts(suppliers);
  }

  async getById(workspaceId: string, supplierId: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: supplierId, workspaceId, deletedAt: null },
    });
    if (!supplier) {
      throw new NotFoundException('Supplier not found.');
    }
    return serializeBigInts(supplier);
  }

  async softDelete(workspaceId: string, userId: string, supplierId: string) {
    const existing = await this.prisma.supplier.findFirst({
      where: { id: supplierId, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Supplier not found.');
    }
    await this.prisma.supplier.update({
      where: { id: supplierId },
      data: { deletedAt: new Date() },
    });
    await this.auditService.record({
      workspaceId,
      userId,
      category: 'SUPPLIER',
      action: 'supplier.deleted',
      entityType: 'Supplier',
      entityId: supplierId,
    });
    return { deleted: true };
  }
}
