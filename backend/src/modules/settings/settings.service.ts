import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { serializeBigInts } from '../../common/money/money.util';

/**
 * PRD section 18 "Financial privacy": "Implement account export and
 * deletion." and section 25 Definition of Done: "Export and deletion
 * workflows work." Export returns the user's own profile plus every
 * workspace-scoped record they are a member of; deletion is a soft,
 * audited account deactivation (never a hard delete of financial history,
 * consistent with "Never silently delete committed transactions").
 */
@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async exportUserData(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        preferredLanguage: true,
        timezone: true,
        currency: true,
        createdAt: true,
      },
    });

    const memberships = await this.prisma.membership.findMany({
      where: { userId, revokedAt: null },
      include: { workspace: true },
    });

    const workspaceExports = await Promise.all(
      memberships.map(async (membership) => {
        const [customers, transactions, invoices] = await Promise.all([
          this.prisma.customer.findMany({ where: { workspaceId: membership.workspaceId } }),
          this.prisma.transaction.findMany({
            where: { workspaceId: membership.workspaceId, createdById: userId },
          }),
          this.prisma.invoice.findMany({ where: { workspaceId: membership.workspaceId } }),
        ]);
        return {
          workspace: membership.workspace,
          role: membership.role,
          customers,
          transactionsCreatedByUser: transactions,
          invoices,
        };
      }),
    );

    await this.auditService.record({
      userId,
      category: 'SETTINGS',
      action: 'settings.data_exported',
    });

    return serializeBigInts({ user, workspaces: workspaceExports });
  }

  /**
   * Soft-deletes the account: deactivates the user, revokes all sessions,
   * and relinquishes workspace memberships. Financial ledger rows the user
   * authored are preserved untouched (audit/history integrity), per the
   * PRD's "never silently delete committed transactions" rule.
   */
  async deleteAccount(userId: string) {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { isActive: false, deletedAt: new Date() },
      }),
      this.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.membership.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.auditService.record({
      userId,
      category: 'SETTINGS',
      action: 'settings.account_deleted',
    });

    return { deleted: true };
  }

  async updatePreferences(
    userId: string,
    preferences: { preferredLanguage?: string; timezone?: string; currency?: string },
  ) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: preferences,
    });

    await this.auditService.record({
      userId,
      category: 'SETTINGS',
      action: 'settings.preferences_updated',
    });

    return updated;
  }
}
