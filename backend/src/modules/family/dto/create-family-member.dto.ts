import { IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateFamilyMemberDto {
  @IsString()
  @MinLength(1)
  displayName!: string;

  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  assignedBudget?: string;
}
