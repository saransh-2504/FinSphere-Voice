import { IsEnum, IsObject, IsOptional, IsString, MinLength } from 'class-validator';
import { WorkspaceType } from '@prisma/client';

export class CreateWorkspaceDto {
  @IsEnum(WorkspaceType)
  type!: WorkspaceType;

  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsObject()
  businessDetails?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  timezone?: string;
}
