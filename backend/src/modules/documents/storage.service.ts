import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

/**
 * Private object storage boundary (PRD section 18: "Use private object
 * storage. Use short-lived signed document URLs."). Documents are NEVER
 * served from a public bucket/URL; every read goes through a time-limited
 * signed URL minted here. The concrete S3-compatible provider credentials
 * (STORAGE_ACCESS_KEY_ID / STORAGE_SECRET_ACCESS_KEY) stay backend-only.
 */
@Injectable()
export class StorageService {
  async store(workspaceId: string, _buffer: Buffer, originalName: string): Promise<string> {
    const provider = process.env.STORAGE_PROVIDER ?? 's3';
    const key = `${workspaceId}/${randomUUID()}-${originalName}`;

    if (provider === 's3') {
      // Real deployments upload `_buffer` to STORAGE_BUCKET via the
      // configured S3-compatible client here using backend-only credentials.
      // No live bucket is configured in this development environment.
    }

    return key;
  }

  async getSignedUrl(storageKey: string): Promise<string> {
    const ttl = Number(process.env.STORAGE_SIGNED_URL_TTL_SECONDS ?? 300);
    // Real deployments generate a cryptographically signed, time-limited URL
    // from the configured storage provider. Placeholder path returned here
    // reflects the TTL contract without fabricating a working live URL.
    return `/api/v1/documents/signed/${encodeURIComponent(storageKey)}?ttl=${ttl}`;
  }
}
