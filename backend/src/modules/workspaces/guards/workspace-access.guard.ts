import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../../prisma/prisma.service';
import { MembershipRole } from '@prisma/client';
import { WORKSPACE_ROLES_KEY } from '../decorators/workspace-roles.decorator';

/**
 * PRD section 15.3 "Multi-tenant security" - non-negotiable rule:
 * "Never trust a workspace ID supplied by the browser without validating
 * membership." This guard re-validates on every request: authenticated
 * user, requested workspace, active membership, and (optionally) role.
 */
@Injectable()
export class WorkspaceAccessGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const workspaceId =
      request.params?.workspaceId ?? request.body?.workspaceId ?? request.query?.workspaceId;

    if (!user?.id) {
      throw new ForbiddenException('Authentication required.');
    }
    if (!workspaceId) {
      throw new ForbiddenException('A workspace ID is required for this operation.');
    }

    const membership = await this.prisma.membership.findFirst({
      where: { workspaceId, userId: user.id, revokedAt: null },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this workspace.');
    }

    const requiredRoles = this.reflector.getAllAndOverride<MembershipRole[] | undefined>(
      WORKSPACE_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(membership.role)) {
      throw new ForbiddenException('Your role does not permit this operation.');
    }

    request.workspaceId = workspaceId;
    request.membership = membership;
    return true;
  }
}
