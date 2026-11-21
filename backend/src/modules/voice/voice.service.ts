import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { IntentExtractionService } from './intent-extraction.service';
import { LedgerService } from '../ledger/ledger.service';
import { CreateTransactionDto } from '../ledger/dto/create-transaction.dto';
import { TransactionType } from '@prisma/client';
import { randomUUID } from 'crypto';
import { serializeBigInts } from '../../common/money/money.util';

const INTENT_TO_TXN_TYPE: Partial<Record<string, TransactionType>> = {
  credit_entry:     TransactionType.CREDIT_GIVEN,
  repayment_entry:  TransactionType.REPAYMENT_RECEIVED,
  expense_entry:    TransactionType.EXPENSE,
  income_entry:     TransactionType.SALE,       // "maal becha" = Sale
  partial_payment:  TransactionType.CREDIT_GIVEN, // pending amount = credit given
};

/**
 * Simple fuzzy similarity: returns 0-1. Used to detect "prem" vs "prem bhai".
 * We consider two names similar if one contains the other as a whole word.
 */
function nameSimilarity(a: string, b: string): number {
  const na = a.toLowerCase().trim();
  const nb = b.toLowerCase().trim();
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.85;
  // Check if first word matches (e.g. "prem" in "prem bhai")
  const aFirst = na.split(/\s+/)[0];
  const bFirst = nb.split(/\s+/)[0];
  if (aFirst === bFirst) return 0.75;
  return 0;
}

@Injectable()
export class VoiceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly intentExtractionService: IntentExtractionService,
    private readonly ledgerService: LedgerService,
  ) {}

  async processTranscript(
    workspaceId: string,
    userId: string,
    transcript: string,
    language = 'hi-en',
  ) {
    if (!transcript?.trim()) throw new BadRequestException('Empty transcript.');

    const extraction = this.intentExtractionService.extract(transcript);

    // ── Customer resolution ─────────────────────────────────────────────────
    let resolvedCustomerId: string | undefined;
    let candidateCustomers: { id: string; name: string }[] = [];
    let fuzzyAlternatives: { id: string; name: string }[] = [];
    let autoCreatedCustomer = false;

    if (extraction.customerName) {
      // 1. Exact / contains match
      const exactMatches = await this.prisma.customer.findMany({
        where: {
          workspaceId,
          deletedAt: null,
          name: { contains: extraction.customerName, mode: 'insensitive' },
        },
        select: { id: true, name: true },
      });

      if (exactMatches.length === 1) {
        resolvedCustomerId = exactMatches[0].id;
      } else if (exactMatches.length > 1) {
        // Multiple exact matches — show picker
        candidateCustomers = exactMatches;
      } else {
        // No exact match — try fuzzy against all customers
        const allCustomers = await this.prisma.customer.findMany({
          where: { workspaceId, deletedAt: null },
          select: { id: true, name: true },
        });

        const similar = allCustomers.filter(
          (c) => nameSimilarity(c.name, extraction.customerName!) >= 0.75,
        );

        if (similar.length > 0) {
          // Similar name exists — ask user: same person or new?
          fuzzyAlternatives = similar;
        } else {
          // No match at all — auto-create the customer
          const newCustomer = await this.prisma.customer.create({
            data: {
              workspaceId,
              name: extraction.customerName,
              openingBalanceMinor: 0n,
            },
          });
          resolvedCustomerId = newCustomer.id;
          autoCreatedCustomer = true;
        }
      }
    }

    // ── Conversation log ────────────────────────────────────────────────────
    const conversation = await this.prisma.conversation.create({
      data: {
        workspaceId,
        userId,
        title: transcript.slice(0, 60),
        messages: [
          {
            role: 'user',
            text: transcript,
            intent: extraction.intent,
            confidence: extraction.confidence,
            createdAt: new Date().toISOString(),
          },
        ],
      },
    });

    const draft = this.buildDraftPreview(extraction, resolvedCustomerId);

    return {
      conversationId: conversation.id,
      transcript,
      language,
      extraction,
      resolvedCustomerId,
      autoCreatedCustomer,
      candidateCustomers: candidateCustomers.length > 1 ? candidateCustomers : undefined,
      fuzzyAlternatives: fuzzyAlternatives.length > 0 ? fuzzyAlternatives : undefined,
      draft,
    };
  }

  private buildDraftPreview(
    extraction: ReturnType<IntentExtractionService['extract']>,
    customerId?: string,
  ) {
    const txnType = INTENT_TO_TXN_TYPE[extraction.intent];
    // For partial payment, record only the pending (credit given) amount
    const amountToRecord = extraction.intent === 'partial_payment'
      ? extraction.pendingAmountMinor
      : extraction.amountMinor;

    if (!txnType || !amountToRecord) return null;

    return {
      type: txnType,
      amountMinor: amountToRecord,
      currency: extraction.currency,
      customerId,
      customerName: extraction.customerName,
      transactionDate: extraction.transactionDate ?? new Date().toISOString(),
      source: 'VOICE' as const,
      requiresConfirmation: true,
    };
  }

  /**
   * Auto-post after voice processing — no confirm step required.
   * Creates or links the customer, then posts the transaction.
   */
  async autoPost(
    workspaceId: string,
    userId: string,
    draft: {
      type: string;
      amountMinor: string;
      currency?: string;
      customerId?: string;
      customerName?: string;
      transactionDate: string;
    },
  ) {
    // If customer name given but no ID yet — create the customer
    let customerId = draft.customerId;
    if (!customerId && draft.customerName) {
      const existing = await this.prisma.customer.findFirst({
        where: {
          workspaceId,
          deletedAt: null,
          name: { equals: draft.customerName, mode: 'insensitive' },
        },
      });
      if (existing) {
        customerId = existing.id;
      } else {
        const created = await this.prisma.customer.create({
          data: {
            workspaceId,
            name: draft.customerName,
            openingBalanceMinor: 0n,
          },
        });
        customerId = created.id;
      }
    }

    const dto: CreateTransactionDto = {
      type: draft.type as TransactionType,
      amount: (Number(draft.amountMinor) / 100).toFixed(2),
      currency: draft.currency ?? 'INR',
      customerId,
      transactionDate: draft.transactionDate,
      source: 'VOICE',
      idempotencyKey: randomUUID(),
    };

    const txn = await this.ledgerService.createTransaction(workspaceId, userId, dto);
    return serializeBigInts(txn);
  }

  async confirmAndPost(
    workspaceId: string,
    userId: string,
    confirmed: Omit<CreateTransactionDto, 'idempotencyKey' | 'source'> & {
      idempotencyKey?: string;
    },
  ) {
    const dto: CreateTransactionDto = {
      ...confirmed,
      source: TransactionType.ADJUSTMENT === confirmed.type ? 'MANUAL' : 'VOICE',
      idempotencyKey: confirmed.idempotencyKey ?? randomUUID(),
    };
    return this.ledgerService.createTransaction(workspaceId, userId, dto);
  }
}
