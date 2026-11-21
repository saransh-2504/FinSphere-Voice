import { Injectable, Logger } from '@nestjs/common';
import FormData from 'form-data';

/**
 * Gnani Prisma v3.0 STT adapter.
 *
 * Docs: https://docs.gnani.ai/api/STT/speech-to-text
 *
 * Endpoint:  POST https://api.vachana.ai/stt/v3
 * Auth:      X-API-Key-ID header
 * Transport: multipart/form-data, synchronous REST (≤ 30 s audio clips)
 * Model:     prisma-v3.0 — Hinglish / Hindi-English code-mixed, auto language detect
 *
 * This adapter is intentionally stateless. The calling service decides whether
 * to call it (when GNANI_API_KEY is set) or fall back to the browser Web Speech
 * transcript already supplied in the request body.
 *
 * The STT flow for FinSphere:
 *   Browser captures audio → sends WAV/WebM blob to POST /voice/transcript
 *   as a multipart field named `audioFile`.
 *   If GNANI_API_KEY is present this adapter transcribes it via Gnani
 *   and returns the text.  Otherwise the caller uses the `transcript` text
 *   already in the request body (browser Web Speech API fallback).
 */

export interface GnaniSttResult {
  transcript: string;
  detectedLanguage?: string;
  processingTimeMs?: number;
}

@Injectable()
export class GnaniSttAdapter {
  private readonly logger = new Logger(GnaniSttAdapter.name);
  private readonly apiKey = process.env.GNANI_API_KEY ?? '';
  private readonly baseUrl = process.env.GNANI_STT_BASE_URL ?? 'https://api.vachana.ai';
  private readonly model = process.env.GNANI_STT_MODEL ?? 'prisma-v3.0';
  /**
   * Default language. 'hi-en' (Hinglish) covers Hindi-English code-mixed
   * speech used by Indian kirana shopkeepers. The model also auto-detects
   * between Indian languages with indic-auto on v3.0.
   */
  private readonly language = process.env.GNANI_STT_LANGUAGE ?? 'hi-en';
  private readonly format = process.env.GNANI_STT_FORMAT ?? 'transcribe';

  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  /**
   * Transcribe an audio buffer using Gnani Prisma v3.0 REST API.
   * @param audioBuffer   Raw audio bytes (WAV, WebM, MP3, OGG, FLAC, AAC, M4A)
   * @param mimeType      MIME type, e.g. 'audio/wav', 'audio/webm'
   * @param filename      Filename hint, e.g. 'recording.wav'
   * @returns             Transcript text and metadata
   */
  async transcribe(
    audioBuffer: Buffer,
    mimeType = 'audio/wav',
    filename = 'recording.wav',
  ): Promise<GnaniSttResult> {
    if (!this.isConfigured) {
      throw new Error(
        'GNANI_API_KEY is not configured. Set it in .env to enable Gnani STT.',
      );
    }

    const form = new FormData();
    form.append('audio_file', audioBuffer, {
      filename,
      contentType: mimeType,
      knownLength: audioBuffer.length,
    });
    form.append('model', this.model);
    // Hinglish auto-detect: prisma-v3.0 supports 'hi-en' and 'indic-auto'
    form.append('language_code', this.language);
    // 'transcribe' enables Inverse Text Normalization (₹500 instead of "panch sau rupaye")
    form.append('format', this.format);
    // Financial context hints improve accuracy for transaction terms
    form.append('topic', 'Financial transactions, udhaar, credit, repayment, kirana shop');
    form.append('keyterms', JSON.stringify([
      'udhaar', 'udhari', 'rupaye', 'rupees', 'wapas', 'kharch', 'bikri',
      'income', 'expense', 'credit', 'repayment', 'khata',
    ]));

    const start = Date.now();
    const response = await fetch(`${this.baseUrl}/stt/v3`, {
      method: 'POST',
      headers: {
        'X-API-Key-ID': this.apiKey,
        ...form.getHeaders(),
      },
      // form-data buffer is compatible with fetch BodyInit at runtime
      body: form.getBuffer() as unknown as BodyInit,
    });

    if (!response.ok) {
      let errorMessage = `Gnani STT error ${response.status}`;
      try {
        const body = await response.json() as { error?: { type?: string; message?: string }; detail?: { message?: string } };
        errorMessage = body?.error?.message ?? body?.detail?.message ?? errorMessage;
      } catch { /* ignore parse errors */ }
      this.logger.error(`Gnani STT failed: ${errorMessage}`);
      throw new Error(errorMessage);
    }

    const body = await response.json() as {
      success: boolean;
      transcript: string;
      detected_language_code?: string;
      processing_time?: number;
      end_to_end_latency?: number;
    };

    if (!body.success || typeof body.transcript !== 'string') {
      throw new Error('Gnani STT returned an unexpected response format.');
    }

    this.logger.log(
      `Gnani STT: "${body.transcript.slice(0, 80)}" ` +
      `lang=${body.detected_language_code ?? 'n/a'} ` +
      `in ${Date.now() - start}ms`,
    );

    return {
      transcript: body.transcript,
      detectedLanguage: body.detected_language_code,
      processingTimeMs: body.processing_time ? body.processing_time * 1000 : undefined,
    };
  }
}
