import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Returns the server-validated workspace id attached by WorkspaceAccessGuard. */
export const WorkspaceId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest();
  return request.workspaceId;
});
