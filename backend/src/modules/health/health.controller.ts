import { Controller, Get } from '@nestjs/common';

/**
 * Unauthenticated liveness/readiness probe for production monitoring
 * (PRD section 11 deployment requirements). Intentionally exposes no
 * financial or account data - just service status.
 */
@Controller({ path: 'health', version: '1' })
export class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'finsphere-voice-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
