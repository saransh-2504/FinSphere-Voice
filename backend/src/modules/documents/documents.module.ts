import { Module } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { DocumentsController } from './documents.controller';
import { StorageService } from './storage.service';
import { OcrAdapter } from './ocr.adapter';
import { AuditModule } from '../audit/audit.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';

@Module({
  imports: [AuditModule, WorkspacesModule],
  providers: [DocumentsService, StorageService, OcrAdapter],
  controllers: [DocumentsController],
  exports: [DocumentsService],
})
export class DocumentsModule {}
