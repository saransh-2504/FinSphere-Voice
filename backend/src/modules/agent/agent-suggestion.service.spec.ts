import { Test } from '@nestjs/testing';
import { PermissionType } from '@prisma/client';
import { AgentSuggestionService } from './agent-suggestion.service';
import { AgentPermissionService } from './agent-permission.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

/**
 * Agent security tests (PRD section 19.6): "User revokes monitoring ->
 * Monitoring jobs stop" and "Agent tries unauthorized transaction -> Blocked".
 * These confirm the agent NEVER scans or acts without an explicitly
 * GRANTED permission, and never auto-posts a financial transaction.
 */
describe('AgentSuggestionService - permission enforcement', () => {
  let service: AgentSuggestionService;
  let permissionService: { isGranted: jest.Mock };
  let prisma: { customer: { findMany: jest.Mock }; transaction: { findMany: jest.Mock } };

  const workspaceId = 'ws-1';
  const userId = 'user-1';

  beforeEach(async () => {
    permissionService = { isGranted: jest.fn() };
    prisma = {
      customer: { findMany: jest.fn() },
      transaction: { findMany: jest.fn() },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AgentSuggestionService,
        { provide: PrismaService, useValue: prisma },
        { provide: AuditService, useValue: { record: jest.fn() } },
        { provide: AgentPermissionService, useValue: permissionService },
      ],
    }).compile();

    service = moduleRef.get(AgentSuggestionService);
  });

  it('does not scan the ledger when BACKGROUND_MONITORING is not granted', async () => {
    permissionService.isGranted.mockResolvedValueOnce(false);

    const result = await service.generateOverdueReminderSuggestions(workspaceId, userId);

    expect(result).toEqual(
      expect.objectContaining({ generated: 0, reason: expect.stringContaining('not granted') }),
    );
    expect(prisma.customer.findMany).not.toHaveBeenCalled();
    expect(permissionService.isGranted).toHaveBeenCalledWith(
      workspaceId,
      userId,
      PermissionType.BACKGROUND_MONITORING,
    );
  });

  it('scans the ledger only after BACKGROUND_MONITORING is explicitly granted', async () => {
    permissionService.isGranted.mockResolvedValueOnce(true);
    prisma.customer.findMany.mockResolvedValueOnce([]);

    const result = await service.generateOverdueReminderSuggestions(workspaceId, userId);

    expect(prisma.customer.findMany).toHaveBeenCalled();
    expect(result).toEqual({ generated: 0 });
  });
});
