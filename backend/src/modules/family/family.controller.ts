import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { FamilyService } from './family.service';
import { CreateFamilyMemberDto } from './dto/create-family-member.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'family', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class FamilyController {
  constructor(private readonly familyService: FamilyService) {}

  @Post('members')
  async addMember(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFamilyMemberDto,
  ) {
    return this.familyService.addMember(workspaceId, user.id, dto);
  }

  @Get('members')
  async listMembers(@WorkspaceId() workspaceId: string) {
    return this.familyService.listMembers(workspaceId);
  }

  @Delete('members/:memberId')
  async removeMember(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('memberId') memberId: string,
  ) {
    return this.familyService.removeMember(workspaceId, user.id, memberId);
  }

  @Get('summary')
  async summary(@WorkspaceId() workspaceId: string) {
    return this.familyService.getHouseholdSummary(workspaceId);
  }
}
