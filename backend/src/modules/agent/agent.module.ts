import { Module } from '@nestjs/common';
import { AgentPermissionService } from './agent-permission.service';
import { AgentSuggestionService } from './agent-suggestion.service';
import { AgentController } from './agent.controller';
import { AuditModule } from '../audit/audit.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
  imports: [AuditModule, WorkspacesModule],
  providers: [AgentPermissionService, AgentSuggestionService],
  controllers: [AgentController],
  exports: [AgentPermissionService, AgentSuggestionService],
})
export class AgentModule {}
