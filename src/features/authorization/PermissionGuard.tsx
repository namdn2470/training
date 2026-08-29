import type { ReactNode } from "react";
import { usePermissionEvaluator } from "./use-permission";
import type { PermissionCode } from "./permissions";

interface BaseProps {
  fallback?: ReactNode;
  children: ReactNode;
}
interface SingleProps extends BaseProps {
  permission: PermissionCode;
  anyOf?: undefined;
  allOf?: undefined;
}
interface AnyProps extends BaseProps {
  permission?: undefined;
  anyOf: ReadonlyArray<PermissionCode>;
  allOf?: undefined;
}
interface AllProps extends BaseProps {
  permission?: undefined;
  anyOf?: undefined;
  allOf: ReadonlyArray<PermissionCode>;
}
export type PermissionGuardProps = SingleProps | AnyProps | AllProps;

/**
 * Renders children only when the permission check passes. If more than one of
 * `permission | anyOf | allOf` is supplied, the guard fails safe (renders the
 * fallback / null). Never throws.
 */
export function PermissionGuard(props: {
  permission?: PermissionCode;
  anyOf?: ReadonlyArray<PermissionCode>;
  allOf?: ReadonlyArray<PermissionCode>;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const evaluator = usePermissionEvaluator();
  const { permission, anyOf, allOf, fallback = null, children } = props;

  const modes = [permission != null, anyOf != null, allOf != null].filter(Boolean).length;
  if (modes !== 1) return <>{fallback}</>;

  let allowed = false;
  if (permission != null) allowed = evaluator.hasPermission(permission);
  else if (anyOf != null) allowed = evaluator.hasAnyPermission(anyOf);
  else if (allOf != null) allowed = evaluator.hasAllPermissions(allOf);

  return <>{allowed ? children : fallback}</>;
}
