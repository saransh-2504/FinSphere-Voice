import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'suppliers', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post()
  async create(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSupplierDto,
  ) {
    return this.suppliersService.create(workspaceId, user.id, dto);
  }

  @Get()
  async list(@WorkspaceId() workspaceId: string) {
    return this.suppliersService.list(workspaceId);
  }

  @Get(':supplierId')
  async get(@WorkspaceId() workspaceId: string, @Param('supplierId') supplierId: string) {
    return this.suppliersService.getById(workspaceId, supplierId);
  }

  @Delete(':supplierId')
  async remove(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('supplierId') supplierId: string,
  ) {
    return this.suppliersService.softDelete(workspaceId, user.id, supplierId);
  }
}
