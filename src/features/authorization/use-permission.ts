import { useMemo } from "react";
import { useAuth } from "@/features/auth/use-auth";
import { useCurrentAccessContext } from "@/features/identity/use-identity-access";
import { createPermissionEvaluator } from "./permission-service";
import { isPermissionCode, type PermissionCode } from "./permissions";
import { isRoleCode, type RoleCode } from "./roles";
import type { PermissionEvaluator } from "./authorization-types";

/**
 * Resolve the caller's authorization state.
 *
 * Source precedence:
 *   1. Backend `CurrentAccessContext` — when the user has a resolved profile
 *      + assignments in the database (BE-1.2). This is the trusted source.
 *   2. Legacy mock authorization on `AuthUser` — non-production only. Used
 *      until every dev/test user has real DB profiles. Fails closed in
 *      production (see `mock-authorization-adapter`).
 *
 * Default-deny:
 *   - No auth user  → empty roles/permissions.
 *   - Backend query is loading or errored → empty (privileged UI hidden).
 */
export function usePermissionEvaluator(): PermissionEvaluator {
  const { user } = useAuth();
  const { data: accessContext, isLoading, isError } = useCurrentAccessContext();

  return useMemo(() => {
    // Not signed in → deny.
    if (!user) {
      return createPermissionEvaluator({ roleCodes: [], permissionCodes: [] });
    }

    // Loading or errored backend context → deny privileged UI.
    if (isLoading || isError) {
      return createPermissionEvaluator({ roleCodes: [], permissionCodes: [] });
    }

    // Backend context resolved with an ACTIVE profile → use backend as source.
    if (accessContext && accessContext.user.id) {
      const roleCodes = (accessContext.roleCodes as unknown[]).filter(isRoleCode) as RoleCode[];
      const permissionCodes = (accessContext.permissionCodes as unknown[]).filter(
        isPermissionCode,
      ) as PermissionCode[];
      return createPermissionEvaluator({ roleCodes, permissionCodes });
    }

    // No backend profile yet — fall back to mock (dev/test only; prod returns
    // empty via mock-authorization-adapter's fail-closed rule).
    const roleCodes = ((user.roleCodes ?? []) as unknown[]).filter(isRoleCode) as RoleCode[];
    const permissionCodes = ((user.permissionCodes ?? []) as unknown[]).filter(
      isPermissionCode,
    ) as PermissionCode[];
    return createPermissionEvaluator({ roleCodes, permissionCodes });
  }, [user, accessContext, isLoading, isError]);
}

export function usePermission(permission: PermissionCode): boolean {
  return usePermissionEvaluator().hasPermission(permission);
}

export function useAnyPermission(permissions: ReadonlyArray<PermissionCode>): boolean {
  return usePermissionEvaluator().hasAnyPermission(permissions);
}

export function useAllPermissions(permissions: ReadonlyArray<PermissionCode>): boolean {
  return usePermissionEvaluator().hasAllPermissions(permissions);
}

/**
 * Same evaluator, plus a `isResolving` flag that is true while the auth
 * session or the backend access context is still loading. Route guards use
 * this to show a loading state instead of a false "permission denied".
 */
export function usePermissionState(): { evaluator: PermissionEvaluator; isResolving: boolean } {
  const { status } = useAuth();
  const { isLoading, isFetching, data } = useCurrentAccessContext();
  const evaluator = usePermissionEvaluator();
  const isResolving =
    status === "loading" || isLoading || (data === undefined && isFetching) || false;
  return { evaluator, isResolving };
}
