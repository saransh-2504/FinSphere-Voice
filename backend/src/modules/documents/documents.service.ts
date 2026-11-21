import { Injectable, NotFoundException } from '@nestjs/common';
import { DocumentExtractionStatus, DocumentType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StorageService } from './storage.service';
import { OcrAdapter } from './ocr.adapter';

/**
 * PRD section 9 "Invoice and receipt intelligence". Documents are stored in
 * PRIVATE object storage (never public URLs) and OCR extraction results are
 * always surfaced as a review-first draft - PRD 9.2: "The AI must never
 * invent: Item prices, Tax rates, GSTIN... If the receipt is blurry or a
 * field is uncertain, request manual review."
 */
@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly storageService: StorageService,
    private readonly ocrAdapter: OcrAdapter,
  ) {}

  async upload(
    workspaceId: string,
    userId: string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    type: DocumentType,
  ) {
    const storageKey = await this.storageService.store(workspaceId, file.buffer, file.originalname);

    const document = await this.prisma.document.create({
      data: {
        workspaceId,
        type,
        storageKey,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        uploadedById: userId,
      },
    });

    const extraction = await this.prisma.documentExtraction.create({
      data: { documentId: document.id, status: DocumentExtractionStatus.PENDING },
    });

    // In production this is queued to a background worker (BullMQ) rather
    // than run inline; kept synchronous here with an explicit mock adapter
    // boundary so the review-first flow is testable end-to-end.
    const result = await this.ocrAdapter.extract(file.buffer, file.mimetype);

    const finalStatus = result.needsReview
      ? DocumentExtractionStatus.NEEDS_REVIEW
      : DocumentExtractionStatus.COMPLETED;

    const updatedExtraction = await this.prisma.documentExtraction.update({
      where: { id: extraction.id },
      data: {
        status: finalStatus,
        rawText: result.rawText,
        extractedJson: result.fields as Prisma.InputJsonValue,
        confidence: result.confidence as Prisma.InputJsonValue,
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'DOCUMENT',
      action: 'document.uploaded',
      entityType: 'Document',
      entityId: document.id,
    });

    return { document, extraction: updatedExtraction };
  }

  async getSignedUrl(workspaceId: string, documentId: string) {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, workspaceId, deletedAt: null },
    });
    if (!document) {
      throw new NotFoundException('Document not found.');
    }
    return { url: await this.storageService.getSignedUrl(document.storageKey) };
  }

  async list(workspaceId: string) {
    return this.prisma.document.findMany({
      where: { workspaceId, deletedAt: null },
      include: { extraction: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async reviewExtraction(
    workspaceId: string,
    userId: string,
    documentId: string,
    reviewedFields: Record<string, unknown>,
  ) {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, workspaceId, deletedAt: null },
      include: { extraction: true },
    });
    if (!document?.extraction) {
      throw new NotFoundException('Document extraction not found.');
    }

    const updated = await this.prisma.documentExtraction.update({
      where: { id: document.extraction.id },
      data: {
        status: DocumentExtractionStatus.COMPLETED,
        extractedJson: reviewedFields as Prisma.InputJsonValue,
        reviewedById: userId,
        reviewedAt: new Date(),
      },
    });

    await this.auditService.record({
      workspaceId,
      userId,
      category: 'DOCUMENT',
      action: 'document.extraction_reviewed',
      entityType: 'Document',
      entityId: documentId,
    });

    return updated;
  }
}
