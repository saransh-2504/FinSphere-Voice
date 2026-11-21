import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';

@Controller({ path: 'audit', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  async list(@WorkspaceId() workspaceId: string, @Query('cursor') cursor?: string) {
    return this.auditService.listForWorkspace(workspaceId, 50, cursor);
  }
}
