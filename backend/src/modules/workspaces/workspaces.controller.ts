import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { WorkspacesService } from './workspaces.service';
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from './guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'workspaces', version: '1' })
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateWorkspaceDto) {
    return this.workspacesService.createWorkspace(user.id, dto);
  }

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.workspacesService.listForUser(user.id);
  }

  @UseGuards(WorkspaceAccessGuard)
  @Get(':workspaceId')
  async get(@CurrentUser() user: AuthenticatedUser, @WorkspaceId() workspaceId: string) {
    return this.workspacesService.getWorkspace(user.id, workspaceId);
  }

  @UseGuards(WorkspaceAccessGuard)
  @Get(':workspaceId/members')
  async members(@WorkspaceId() workspaceId: string) {
    return this.workspacesService.listMembers(workspaceId);
  }

  @UseGuards(WorkspaceAccessGuard)
  @Post(':workspaceId/members/invite')
  async invite(
    @CurrentUser() user: AuthenticatedUser,
    @WorkspaceId() workspaceId: string,
    @Body() dto: InviteMemberDto,
  ) {
    return this.workspacesService.inviteMember(user.id, workspaceId, dto);
  }

  @UseGuards(WorkspaceAccessGuard)
  @Delete(':workspaceId/members/:membershipId')
  async removeMember(
    @CurrentUser() user: AuthenticatedUser,
    @WorkspaceId() workspaceId: string,
    @Param('membershipId') membershipId: string,
  ) {
    return this.workspacesService.removeMember(user.id, workspaceId, membershipId);
  }
}
