import { Injectable } from '@nestjs/common';

export interface OcrExtractionResult {
  rawText: string;
  fields: Record<string, unknown>;
  confidence: Record<string, number>;
  needsReview: boolean;
}

/**
 * Pluggable OCR/document-intelligence boundary (PRD section 4 tech stack:
 * "Document intelligence: OCR + vision extraction"). The concrete provider
 * is selected via OCR_PROVIDER and its API key stays backend-only
 * (never exposed to the frontend). This mock implementation deliberately
 * ALWAYS flags results for manual review, honoring PRD 9.2: "If the receipt
 * is blurry or a field is uncertain, request manual review" and "The AI
 * must never invent... item prices, tax rates, GSTIN..." No real OCR
 * vendor credentials are configured in this environment; wiring a real
 * provider here is a configuration change, not an architecture change.
 */
@Injectable()
export class OcrAdapter {
  async extract(_buffer: Buffer, _mimeType: string): Promise<OcrExtractionResult> {
    const provider = process.env.OCR_PROVIDER ?? 'mock';

    if (provider === 'mock') {
      return {
        rawText: '',
        fields: {},
        confidence: {},
        needsReview: true,
      };
    }

    // Real provider integrations (e.g. a vision/OCR API) would be invoked
    // here using OCR_API_KEY from the backend environment only.
    throw new Error(`OCR provider "${provider}" is not yet configured in this environment.`);
  }
}
