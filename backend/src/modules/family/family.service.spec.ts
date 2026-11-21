import { Test } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { WorkspaceType } from '@prisma/client';
import { FamilyService } from './family.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

/**
 * PRD section 12.4 "Family and business data must never mix in reports."
 * This test proves family-only operations are rejected against a BUSINESS
 * workspace, enforcing workspace-type isolation at the service layer (in
 * addition to the per-request WorkspaceAccessGuard membership check).
 */
describe('FamilyService - workspace type isolation', () => {
  let service: FamilyService;
  let prisma: { workspace: { findUnique: jest.Mock }; familyMember: Record<string, jest.Mock> };

  beforeEach(async () => {
    prisma = {
      workspace: { findUnique: jest.fn() },
      familyMember: { create: jest.fn(), findMany: jest.fn() },
    };
    const moduleRef = await Test.createTestingModule({
      providers: [
        FamilyService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();
    service = moduleRef.get(FamilyService);
  });

  it('rejects adding a family member to a BUSINESS workspace', async () => {
    prisma.workspace.findUnique.mockResolvedValueOnce({ id: 'ws-1', type: WorkspaceType.BUSINESS });

    await expect(service.addMember('ws-1', 'user-1', { displayName: 'Dad' })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.familyMember.create).not.toHaveBeenCalled();
  });

  it('allows adding a family member to a FAMILY workspace', async () => {
    prisma.workspace.findUnique.mockResolvedValueOnce({ id: 'ws-2', type: WorkspaceType.FAMILY });
    prisma.familyMember.create.mockResolvedValueOnce({ id: 'fm-1', displayName: 'Dad' });

    const result = await service.addMember('ws-2', 'user-1', { displayName: 'Dad' });
    expect(result).toEqual(expect.objectContaining({ displayName: 'Dad' }));
  });
});
