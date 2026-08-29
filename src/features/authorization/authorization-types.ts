import type { PermissionCode } from "./permissions";
import type { RoleCode } from "./roles";

export interface AuthorizationContext {
  roleCodes: ReadonlyArray<RoleCode>;
  permissionCodes: ReadonlyArray<PermissionCode>;
}

export interface PermissionEvaluator {
  hasPermission: (permission: PermissionCode) => boolean;
  hasAnyPermission: (permissions: ReadonlyArray<PermissionCode>) => boolean;
  hasAllPermissions: (permissions: ReadonlyArray<PermissionCode>) => boolean;
}
