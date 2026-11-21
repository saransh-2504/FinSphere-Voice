import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { InsightsService } from './insights.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';

@Controller({ path: 'insights', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get('dashboard')
  async dashboard(
    @WorkspaceId() workspaceId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.insightsService.getDashboardOverview(workspaceId, {
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
    });
  }

  @Get('categories')
  async categories(
    @WorkspaceId() workspaceId: string,
    @Query('kind') kind: 'income' | 'expense' = 'expense',
  ) {
    return this.insightsService.getCategoryBreakdown(workspaceId, kind);
  }

  @Get('customers-outstanding')
  async customersOutstanding(@WorkspaceId() workspaceId: string) {
    return this.insightsService.getCustomerWiseOutstanding(workspaceId);
  }
}
