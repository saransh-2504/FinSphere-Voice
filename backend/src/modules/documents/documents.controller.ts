import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentType } from '@prisma/client';
import { DocumentsService } from './documents.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WorkspaceAccessGuard } from '../workspaces/guards/workspace-access.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { WorkspaceId } from '../../common/decorators/workspace-id.decorator';
import { AuthenticatedUser } from '../auth/strategies/jwt.strategy';

@Controller({ path: 'documents', version: '1' })
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 15 * 1024 * 1024 } }))
  async upload(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
    @Body('type') type: DocumentType = DocumentType.RECEIPT,
  ) {
    return this.documentsService.upload(workspaceId, user.id, file, type);
  }

  @Get()
  async list(@WorkspaceId() workspaceId: string) {
    return this.documentsService.list(workspaceId);
  }

  @Get(':documentId/signed-url')
  async signedUrl(@WorkspaceId() workspaceId: string, @Param('documentId') documentId: string) {
    return this.documentsService.getSignedUrl(workspaceId, documentId);
  }

  @Post(':documentId/review')
  async review(
    @WorkspaceId() workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Param('documentId') documentId: string,
    @Body() fields: Record<string, unknown>,
  ) {
    return this.documentsService.reviewExtraction(workspaceId, user.id, documentId, fields);
  }
}
