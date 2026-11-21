import {
  Body,
  Controller,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VoiceService } from './voice.service';
import { GnaniSttAdapter } from './gnani-stt.adapter';
import { GnaniTtsAdapter } from './gnani-tts.adapter';
import { ProcessTranscriptDto } from './dto/process-transcript.dto';
import { CreateTransactionDto } from '../ledger/dto/create-transaction.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'voice', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class VoiceController {
  constructor(
    private readonly voiceService: VoiceService,
    private readonly gnaniStt: GnaniSttAdapter,
    private readonly gnaniTts: GnaniTtsAdapter,
  ) {}

  /**
   * POST /v1/voice/transcript
   *
   * Accepts two modes:
   *
   * Mode A — text only (existing browser Web Speech API flow):
   *   Content-Type: application/json
   *   Body: { transcript: string, language?: string }
   *
   * Mode B — audio upload (Gnani STT flow, requires GNANI_API_KEY):
   *   Content-Type: multipart/form-data
   *   Fields: audioFile (file), language? (string)
   *   The controller transcribes the audio via Gnani Prisma v3.0,
   *   then processes the resulting transcript through the same pipeline.
   *
   * Both modes return the same response shape (draft, extraction, conversationId).
   * The response also includes `ttsAudioDataUri` when GNANI_API_KEY is set
   * and a TTS response text is available — the frontend can play it directly.
   */
  @Post('transcript')
  @UseInterceptors(FileInterceptor('audioFile'))
  async processTranscript(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ProcessTranscriptDto,
    @UploadedFile() audioFile?: Express.Multer.File,
  ) {
    let transcript = dto.transcript ?? '';
    let language = dto.language ?? 'hi-en';

    // Mode B: audio file uploaded — use Gnani STT to transcribe
    if (audioFile && this.gnaniStt.isConfigured) {
      const sttResult = await this.gnaniStt.transcribe(
        audioFile.buffer,
        audioFile.mimetype,
        audioFile.originalname ?? 'recording.wav',
      );
      transcript = sttResult.transcript;
      language = sttResult.detectedLanguage ?? language;
    }

    const result = await this.voiceService.processTranscript(
      workspaceId,
      user.id,
      transcript,
      language,
    );

    // Generate TTS response when Gnani is configured and there is a draft
    let ttsAudioDataUri: string | null = null;
    if (this.gnaniTts.isConfigured && result.draft) {
      const lang = dto.language ?? 'hi-en';
      const ttsText = this.buildTtsResponse({ ...result, language: lang });
      ttsAudioDataUri = await this.gnaniTts.synthesizeToDataUri(ttsText, lang);
    }

    return { ...result, ttsAudioDataUri };
  }

  @Post('confirm')
  async confirm(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTransactionDto,
  ) {
    return this.voiceService.confirmAndPost(workspaceId, user.id, dto);
  }

  @Post('auto-post')
  async autoPost(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: {
      type: string;
      amountMinor: string;
      currency?: string;
      customerId?: string;
      customerName?: string;
      transactionDate: string;
    },
  ) {
    return this.voiceService.autoPost(workspaceId, user.id, body);
  }

  /**
   * Build a natural-language TTS confirmation message in the same language
   * the user spoke — Hindi (Devanagari), English, or Hinglish.
   */
  private buildTtsResponse(result: {
    draft?: { type: string; amountMinor: string; customerName?: string } | null;
    extraction: { intent: string };
    language?: string;
  }): string {
    const draft = result.draft;
    const lang = result.language ?? 'hi-en';

    if (!draft) {
      if (lang === 'hi-IN') return 'मुझे आपका आदेश समझ नहीं आया। कृपया दोबारा बोलें।';
      if (lang === 'en-IN') return 'I could not understand your command. Please try again.';
      return 'Mujhe aapka command samajh nahi aaya. Kripya dobara bolein.';
    }

    const amountRupees = Math.round(Number(draft.amountMinor) / 100);
    const customer = draft.customerName;

    if (lang === 'hi-IN') {
      // Pure Hindi Devanagari responses
      const customerPart = customer ? ` ${customer} के लिए` : '';
      switch (draft.type) {
        case 'CREDIT_GIVEN':
          return `${amountRupees} रुपये${customerPart} का उधार रिकॉर्ड हो गया। कृपया पुष्टि करें।`;
        case 'REPAYMENT_RECEIVED':
          return `${amountRupees} रुपये${customerPart} की वापसी रिकॉर्ड हो गई। कृपया पुष्टि करें।`;
        case 'EXPENSE':
          return `${amountRupees} रुपये का खर्च रिकॉर्ड हो गया। कृपया पुष्टि करें।`;
        case 'INCOME':
          return `${amountRupees} रुपये की आमदनी रिकॉर्ड हो गई। कृपया पुष्टि करें।`;
        default:
          return `${amountRupees} रुपये का लेनदेन रिकॉर्ड हो गया। कृपया पुष्टि करें।`;
      }
    }

    if (lang === 'en-IN') {
      // Pure English responses
      const customerPart = customer ? ` for ${customer}` : '';
      switch (draft.type) {
        case 'CREDIT_GIVEN':
          return `Credit of ${amountRupees} rupees${customerPart} recorded. Please confirm.`;
        case 'REPAYMENT_RECEIVED':
          return `Repayment of ${amountRupees} rupees${customerPart} recorded. Please confirm.`;
        case 'EXPENSE':
          return `Expense of ${amountRupees} rupees recorded. Please confirm.`;
        case 'INCOME':
          return `Income of ${amountRupees} rupees recorded. Please confirm.`;
        default:
          return `Transaction of ${amountRupees} rupees recorded. Please confirm.`;
      }
    }

    // Default: Hinglish
    const customerPart = customer ? ` ${customer} ke liye` : '';
    switch (draft.type) {
      case 'CREDIT_GIVEN':
        return `${amountRupees} rupaye${customerPart} ka udhaar record ho gaya. Confirm karein.`;
      case 'REPAYMENT_RECEIVED':
        return `${amountRupees} rupaye${customerPart} ki wapsi record ho gayi. Confirm karein.`;
      case 'EXPENSE':
        return `${amountRupees} rupaye ka kharcha record ho gaya. Confirm karein.`;
      case 'INCOME':
        return `${amountRupees} rupaye ki income record ho gayi. Confirm karein.`;
      default:
        return `${amountRupees} rupaye ka transaction record ho gaya. Confirm karein.`;
    }
  }
}
