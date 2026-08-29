import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { usePermissionState } from "./use-permission";
import type { PermissionCode } from "./permissions";
import { PermissionDenied } from "@/components/shared/states/PermissionDenied";

interface Props {
  permission?: PermissionCode;
  anyOf?: ReadonlyArray<PermissionCode>;
  allOf?: ReadonlyArray<PermissionCode>;
  children: ReactNode;
}

export function RoutePermissionGuard({ permission, anyOf, allOf, children }: Props) {
  const { evaluator, isResolving } = usePermissionState();
  const modes = [permission != null, anyOf != null, allOf != null].filter(Boolean).length;

  if (isResolving) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center" aria-busy="true">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  let allowed = false;
  if (modes !== 1) {
    allowed = false;
  } else if (permission != null) allowed = evaluator.hasPermission(permission);
  else if (anyOf != null) allowed = evaluator.hasAnyPermission(anyOf);
  else if (allOf != null) allowed = evaluator.hasAllPermissions(allOf);

  if (!allowed) return <PermissionDenied />;
  return <>{children}</>;
}
