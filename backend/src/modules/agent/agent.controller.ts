import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AgentSuggestionStatus } from '@prisma/client';
import { AgentPermissionService } from './agent-permission.service';
import { AgentSuggestionService } from './agent-suggestion.service';
import { RequestPermissionDto, RevokePermissionDto } from './dto/update-permission.dto';
import { DecideSuggestionDto } from './dto/decide-suggestion.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'agent', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class AgentController {
  constructor(
    private readonly permissionService: AgentPermissionService,
    private readonly suggestionService: AgentSuggestionService,
  ) {}

  @Get('permissions')
  async listPermissions(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.permissionService.listPermissions(workspaceId, user.id);
  }

  @Post('permissions/grant')
  async grant(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestPermissionDto,
  ) {
    return this.permissionService.grantPermission(workspaceId, user.id, dto.type);
  }

  @Post('permissions/revoke')
  async revoke(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RevokePermissionDto,
  ) {
    return this.permissionService.revokePermission(workspaceId, user.id, dto.type);
  }

  @Get('suggestions')
  async listSuggestions(
    @WorkspaceId() workspaceId: string,
    @Query('status') status?: AgentSuggestionStatus,
  ) {
    return this.suggestionService.listSuggestions(workspaceId, status);
  }

  @Post('suggestions/scan')
  async scan(@WorkspaceId() workspaceId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.suggestionService.generateOverdueReminderSuggestions(workspaceId, user.id);
  }

  @Post('suggestions/:suggestionId/decide')
  async decide(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('suggestionId') suggestionId: string,
    @Body() dto: DecideSuggestionDto,
  ) {
    return this.suggestionService.decideSuggestion(
      workspaceId,
      user.id,
      suggestionId,
      dto.decision,
    );
  }

  @Get('actions')
  async listActions(@WorkspaceId() workspaceId: string) {
    return this.suggestionService.listActions(workspaceId);
  }
}
