import { IsEnum, IsISO8601, IsOptional, IsString, IsUUID } from 'class-validator';
import { PaymentMethod, TransactionSource, TransactionType } from '@prisma/client';

export class CreateTransactionDto {
  @IsEnum(TransactionType)
  type!: TransactionType;

  @IsString()
  amount!: string; // decimal string, e.g. "500.00" - converted server-side to paise

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsUUID()
  supplierId?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsISO8601()
  transactionDate!: string;

  @IsOptional()
  @IsEnum(TransactionSource)
  source?: TransactionSource;

  @IsOptional()
  @IsString()
  note?: string;

  @IsString()
  idempotencyKey!: string;

  @IsOptional()
  @IsString()
  voiceSessionId?: string;
}
