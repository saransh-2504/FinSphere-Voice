import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'customers', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  async create(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCustomerDto,
  ) {
    return this.customersService.create(workspaceId, user.id, dto);
  }

  @Get()
  async list(@WorkspaceId() workspaceId: string) {
    return this.customersService.list(workspaceId);
  }

  @Get(':customerId')
  async get(@WorkspaceId() workspaceId: string, @Param('customerId') customerId: string) {
    return this.customersService.getById(workspaceId, customerId);
  }

  @Get(':customerId/statement')
  async statement(@WorkspaceId() workspaceId: string, @Param('customerId') customerId: string) {
    return this.customersService.getStatement(workspaceId, customerId);
  }

  @Patch(':customerId')
  async update(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('customerId') customerId: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.customersService.update(workspaceId, user.id, customerId, dto);
  }

  @Delete(':customerId')
  async remove(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('customerId') customerId: string,
  ) {
    return this.customersService.softDelete(workspaceId, user.id, customerId);
  }
}
