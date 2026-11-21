import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { TransactionType } from '@prisma/client';
import { LedgerService } from './ledger.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { CorrectTransactionDto } from './dto/correct-transaction.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'ledger', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class LedgerController {
  constructor(private readonly ledgerService: LedgerService) {}

  @Post('transactions')
  async createTransaction(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTransactionDto,
  ) {
    return this.ledgerService.createTransaction(workspaceId, user.id, dto);
  }

  @Get('transactions')
  async listTransactions(
    @WorkspaceId() workspaceId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('customerId') customerId?: string,
    @Query('type') type?: TransactionType,
  ) {
    return this.ledgerService.listTransactions(workspaceId, {
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
      customerId,
      type,
    });
  }

  @Get('transactions/:transactionId')
  async getTransaction(
    @WorkspaceId() workspaceId: string,
    @Param('transactionId') transactionId: string,
  ) {
    return this.ledgerService.getTransaction(workspaceId, transactionId);
  }

  @Post('transactions/:transactionId/reverse')
  async reverseTransaction(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('transactionId') transactionId: string,
    @Body('reason') reason?: string,
  ) {
    return this.ledgerService.reverseTransaction(workspaceId, user.id, transactionId, reason);
  }

  @Post('transactions/:transactionId/correct')
  async correctTransaction(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('transactionId') transactionId: string,
    @Body() dto: CorrectTransactionDto,
  ) {
    return this.ledgerService.correctTransaction(workspaceId, user.id, transactionId, dto);
  }
}
