import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'invoices', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post()
  async createDraft(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateInvoiceDto,
  ) {
    return this.invoicesService.createDraft(workspaceId, user.id, dto);
  }

  @Get()
  async list(@WorkspaceId() workspaceId: string) {
    return this.invoicesService.list(workspaceId);
  }

  @Get(':invoiceId')
  async get(@WorkspaceId() workspaceId: string, @Param('invoiceId') invoiceId: string) {
    return this.invoicesService.getById(workspaceId, invoiceId);
  }

  @Post(':invoiceId/finalize')
  async finalize(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.invoicesService.finalize(workspaceId, user.id, invoiceId);
  }
}
