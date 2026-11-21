import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, VersioningType } from '@nestjs/common';
import request from 'supertest';
import { HealthModule } from '../src/modules/health/health.module';

/**
 * Minimal E2E smoke test (PRD section 19.3). A full end-to-end journey
 * suite (signup -> workspace -> transaction -> voice -> agent) requires a
 * live PostgreSQL/Redis instance and is documented in docs/TESTING.md as
 * "implemented but not yet run in this environment" - no database server
 * is available in this sandbox. This test proves the HTTP layer itself
 * (routing, Nest bootstrap, versioning) works end-to-end without a DB.
 */
describe('Health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [HealthModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /v1/health returns ok status', async () => {
    const response = await request(app.getHttpServer()).get('/v1/health').expect(200);
    expect(response.body).toEqual(
      expect.objectContaining({ status: 'ok', service: 'finsphere-voice-backend' }),
    );
  });
});
