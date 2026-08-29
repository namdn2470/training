import { useQuery } from "@tanstack/react-query";
import { auditQueryKeys } from "@/data/query-keys/audit-query-keys";
import { useAuth } from "@/features/auth/use-auth";
import { useAnyPermission } from "@/features/authorization/use-permission";
import { PERMISSIONS } from "@/features/authorization/permissions";
import { getAuditService } from "./audit-service-singleton";
import type { AuditQuery } from "@/application/dto/audit";
import type { EntityId } from "@/domain/common/ids";

/**
 * Permission-aware hooks. Default-deny: if the caller lacks
 * `audit.event.read` (or `audit.security.read`), the query is disabled.
 * The frontend permission map only advertises the legacy set today; we
 * accept AUDIT_LOGS_VIEW as the gating client-side permission and rely on
 * DB RLS for server-side enforcement.
 */
function useCanReadAudit(): boolean {
  return useAnyPermission([PERMISSIONS.AUDIT_LOGS_VIEW]);
}

export function useAuditEvents(query: AuditQuery) {
  const { user } = useAuth();
  const canRead = useCanReadAudit();
  return useQuery({
    queryKey: auditQueryKeys.list(query),
    queryFn: async () => {
      const r = await getAuditService().listEvents(query);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id && canRead,
    staleTime: 15_000,
  });
}

export function useAuditEvent(id: EntityId | null) {
  const { user } = useAuth();
  const canRead = useCanReadAudit();
  return useQuery({
    queryKey: auditQueryKeys.event(id ?? "none"),
    queryFn: async () => {
      if (!id) return null;
      const r = await getAuditService().getEvent(id);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id && !!id && canRead,
    staleTime: 15_000,
  });
}

export function useAuditStatistics(input: {
  tenantId?: EntityId | null;
  from?: string | null;
  to?: string | null;
}) {
  const { user } = useAuth();
  const canRead = useCanReadAudit();
  return useQuery({
    queryKey: auditQueryKeys.statistics(input),
    queryFn: async () => {
      const r = await getAuditService().getStatistics(input);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id && canRead,
    staleTime: 30_000,
  });
}

export function useAuditIntegrity(tenantId: EntityId | null) {
  const { user } = useAuth();
  const canRead = useCanReadAudit();
  return useQuery({
    queryKey: auditQueryKeys.integrity(tenantId),
    queryFn: async () => {
      const r = await getAuditService().verifyChain(tenantId);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id && canRead,
    staleTime: 60_000,
  });
}
