import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsIn(['income', 'expense'])
  kind!: 'income' | 'expense';

  @IsOptional()
  @IsString()
  icon?: string;
}
