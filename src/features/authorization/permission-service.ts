import { ROLE_CODES, type RoleCode } from "./roles";
import { isPermissionCode, type PermissionCode } from "./permissions";
import type { AuthorizationContext, PermissionEvaluator } from "./authorization-types";

/**
 * Create a permission evaluator from an authorization context. Pure, does not
 * mutate its inputs. SYSTEM_ADMIN short-circuits to true for any known permission.
 */
export function createPermissionEvaluator(ctx: AuthorizationContext): PermissionEvaluator {
  const roleSet = new Set<RoleCode>(ctx.roleCodes);
  const permSet = new Set<PermissionCode>(ctx.permissionCodes);
  const isSystemAdmin = roleSet.has(ROLE_CODES.SYSTEM_ADMIN);

  const hasPermission = (permission: PermissionCode): boolean => {
    if (!isPermissionCode(permission)) return false;
    if (isSystemAdmin) return true;
    return permSet.has(permission);
  };

  const hasAnyPermission = (permissions: ReadonlyArray<PermissionCode>): boolean => {
    if (!permissions || permissions.length === 0) return false;
    for (const p of permissions) if (hasPermission(p)) return true;
    return false;
  };

  const hasAllPermissions = (permissions: ReadonlyArray<PermissionCode>): boolean => {
    // Empty allOf → true (vacuous truth); documented and tested.
    if (!permissions || permissions.length === 0) return true;
    for (const p of permissions) if (!hasPermission(p)) return false;
    return true;
  };

  return { hasPermission, hasAnyPermission, hasAllPermissions };
}
