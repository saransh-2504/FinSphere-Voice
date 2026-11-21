import { IsBoolean, IsEnum, IsObject, IsOptional } from 'class-validator';
import { ReminderType } from '@prisma/client';

export class ConfigureReminderDto {
  @IsEnum(ReminderType)
  type!: ReminderType;

  @IsBoolean()
  isEnabled!: boolean;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}
