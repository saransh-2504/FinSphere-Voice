import { Module } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { WorkspacesController } from './workspaces.controller';
import { WorkspaceAccessGuard } from './guards/workspace-access.guard';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [AuditModule],
  providers: [WorkspacesService, WorkspaceAccessGuard],
  controllers: [WorkspacesController],
  exports: [WorkspacesService, WorkspaceAccessGuard],
})
export class WorkspacesModule {}
