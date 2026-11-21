import { IsEnum } from 'class-validator';
import { PermissionType } from '@prisma/client';

export class RequestPermissionDto {
  @IsEnum(PermissionType)
  type!: PermissionType;
}

export class RevokePermissionDto {
  @IsEnum(PermissionType)
  type!: PermissionType;
}
