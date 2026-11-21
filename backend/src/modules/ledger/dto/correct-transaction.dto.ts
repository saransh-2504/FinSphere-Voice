import { IsOptional, IsString } from 'class-validator';

/**
 * A correction never mutates the original row in place (PRD 7.2: "Never
 * silently delete committed transactions. Use audited reversals or
 * corrections."). It reverses the original transaction and posts a new
 * one with the corrected amount, preserving full history.
 */
export class CorrectTransactionDto {
  @IsString()
  correctedAmount!: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsString()
  idempotencyKey!: string;
}
