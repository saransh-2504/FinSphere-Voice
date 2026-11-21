import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { VoiceService } from './voice.service';
import { VoiceController } from './voice.controller';
import { IntentExtractionService } from './intent-extraction.service';
import { GnaniSttAdapter } from './gnani-stt.adapter';
import { GnaniTtsAdapter } from './gnani-tts.adapter';
import { LedgerModule } from '../ledger/ledger.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
  imports: [
    LedgerModule,
    WorkspacesModule,
    // Store uploaded audio in memory (never on disk) — files are small
    // voice clips ≤ 30 s. The buffer is forwarded to Gnani STT and
    // discarded; audio is never persisted to storage.
    MulterModule.register({ storage: undefined, limits: { fileSize: 10 * 1024 * 1024 } }),
  ],
  providers: [VoiceService, IntentExtractionService, GnaniSttAdapter, GnaniTtsAdapter],
  controllers: [VoiceController],
  exports: [VoiceService, IntentExtractionService, GnaniSttAdapter, GnaniTtsAdapter],
})
export class VoiceModule {}
