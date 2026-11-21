import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(workspaceId: string, kind?: 'income' | 'expense') {
    return this.prisma.category.findMany({
      where: { workspaceId, ...(kind ? { kind } : {}) },
      orderBy: { name: 'asc' },
    });
  }

  async create(workspaceId: string, name: string, kind: 'income' | 'expense', icon?: string) {
    return this.prisma.category.create({
      data: { workspaceId, name, kind, icon },
    });
  }
}
