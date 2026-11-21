import { Injectable, Logger } from '@nestjs/common';

export interface GnaniTtsResult {
  audioBuffer: Buffer;
  mimeType: string;
}

/**
 * Gnani Timbre v2.5 TTS adapter.
 * Docs: https://docs.gnani.ai/api/TTS/tts-inference
 * Endpoint: POST https://api.vachana.ai/api/v1/tts/inference
 * Auth: X-API-Key-ID header
 *
 * Automatically picks the right voice and language code based on
 * the detected script of the user's transcript:
 *   hi-IN  → Nalini  (Hindi female, Devanagari)
 *   en-IN  → Kaveri  (English female)
 *   hi-en  → Poorvi  (Hinglish female)
 *
 * Returns null gracefully when GNANI_API_KEY is not set.
 */
@Injectable()
export class GnaniTtsAdapter {
  private readonly logger = new Logger(GnaniTtsAdapter.name);
  private readonly apiKey = process.env.GNANI_API_KEY ?? '';
  private readonly baseUrl = process.env.GNANI_TTS_BASE_URL ?? 'https://api.vachana.ai';
  private readonly model = process.env.GNANI_TTS_MODEL ?? 'timbre-v2.5';
  private readonly speed = parseFloat(process.env.GNANI_TTS_SPEED ?? '1.0');

  get isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  /** Pick voice + language for Gnani based on detected script. */
  private resolveVoiceLang(language?: string): { voice: string; lang: string } {
    if (language === 'hi-IN') return { voice: 'Nalini', lang: 'hi-IN' };
    if (language === 'en-IN') return { voice: 'Kaveri', lang: 'en-IN' };
    // Default / Hinglish
    return { voice: 'Poorvi', lang: 'hi-en' };
  }

  async synthesize(text: string, language?: string): Promise<GnaniTtsResult | null> {
    if (!this.isConfigured) {
      this.logger.debug('GNANI_API_KEY not set — TTS skipped.');
      return null;
    }
    if (!text.trim()) return null;

    const { voice, lang } = this.resolveVoiceLang(language);
    const start = Date.now();

    const response = await fetch(`${this.baseUrl}/api/v1/tts/inference`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key-ID': this.apiKey,
      },
      body: JSON.stringify({
        text: text.slice(0, 2000),
        voice,
        model: this.model,
        language: lang,
        speed: this.speed,
        audio_config: {
          sample_rate: 16000,
          num_channels: 1,
          sample_width: 2,
          encoding: 'linear_pcm',
          container: 'wav',
        },
      }),
    });

    if (!response.ok) {
      let msg = `Gnani TTS error ${response.status}`;
      try {
        const body = await response.json() as { message?: string; detail?: { message?: string } };
        msg = body?.message ?? body?.detail?.message ?? msg;
      } catch { /* ignore */ }
      this.logger.error(`Gnani TTS failed: ${msg}`);
      return null; // TTS failure is non-fatal
    }

    const mimeType = response.headers.get('content-type') ?? 'audio/wav';
    const audioBuffer = Buffer.from(await response.arrayBuffer());

    this.logger.log(
      `Gnani TTS [${lang}/${voice}]: ${audioBuffer.length} bytes in ${Date.now() - start}ms`,
    );

    return { audioBuffer, mimeType };
  }

  async synthesizeToDataUri(text: string, language?: string): Promise<string | null> {
    const result = await this.synthesize(text, language);
    if (!result) return null;
    return `data:${result.mimeType};base64,${result.audioBuffer.toString('base64')}`;
  }
}
