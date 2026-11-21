import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigureReminderDto } from './dto/configure-reminder.dto';

/**
 * PRD section 13.3 "Intelligent reminders": "Every scheduled reminder must
 * be user-configured or explicitly enabled." Reminders default to disabled
 * (isEnabled: false in the schema) and only run once a user opts in here.
 */
@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listNotifications(workspaceId: string, userId: string) {
    return this.prisma.notification.findMany({
      where: { workspaceId, userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(workspaceId: string, userId: string, notificationId: string) {
    await this.prisma.notification.updateMany({
      where: { id: notificationId, workspaceId, userId },
      data: { readAt: new Date() },
    });
    return { read: true };
  }

  async listReminders(workspaceId: string) {
    return this.prisma.reminder.findMany({ where: { workspaceId } });
  }

  async configureReminder(workspaceId: string, dto: ConfigureReminderDto) {
    const existing = await this.prisma.reminder.findFirst({
      where: { workspaceId, type: dto.type },
    });

    if (existing) {
      return this.prisma.reminder.update({
        where: { id: existing.id },
        data: { isEnabled: dto.isEnabled, config: dto.config as Prisma.InputJsonValue },
      });
    }

    return this.prisma.reminder.create({
      data: {
        workspaceId,
        type: dto.type,
        isEnabled: dto.isEnabled,
        config: dto.config as Prisma.InputJsonValue,
      },
    });
  }
}
