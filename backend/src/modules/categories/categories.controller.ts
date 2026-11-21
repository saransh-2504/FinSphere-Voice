import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';

@Controller({ path: 'categories', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async list(@WorkspaceId() workspaceId: string, @Query('kind') kind?: 'income' | 'expense') {
    return this.categoriesService.list(workspaceId, kind);
  }

  @Post()
  async create(@WorkspaceId() workspaceId: string, @Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(workspaceId, dto.name, dto.kind, dto.icon);
  }
}
