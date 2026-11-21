import { SetMetadata } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';

export const WORKSPACE_ROLES_KEY = 'workspaceRoles';

/** Restricts a route to members holding one of the given workspace roles. */
export const WorkspaceRoles = (...roles: MembershipRole[]) =>
  SetMetadata(WORKSPACE_ROLES_KEY, roles);
