import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { ConfigureReminderDto } from './dto/configure-reminder.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'notifications', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async list(@WorkspaceId() workspaceId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.listNotifications(workspaceId, user.id);
  }

  @Post(':notificationId/read')
  async markRead(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('notificationId') notificationId: string,
  ) {
    return this.notificationsService.markRead(workspaceId, user.id, notificationId);
  }

  @Get('reminders')
  async listReminders(@WorkspaceId() workspaceId: string) {
    return this.notificationsService.listReminders(workspaceId);
  }

  @Post('reminders')
  async configureReminder(@WorkspaceId() workspaceId: string, @Body() dto: ConfigureReminderDto) {
    return this.notificationsService.configureReminder(workspaceId, dto);
  }
}
