import { err, ok, type Result } from "@/application/common";
import type {
  AuditEvent,
  AuditIntegritySummary,
  AuditStatistics,
} from "@/domain/entities/audit-event";
import type { AuditQuery } from "@/application/dto/audit";
import { normalizeAuditQuery } from "@/application/dto/audit";
import type { AuditRepository } from "@/data/contracts";
import type { EntityId } from "@/domain/common/ids";
import { supabaseClient } from "@/data/client/supabase-client";
import { mapSupabaseError } from "./map-supabase-error";
import { mapAuditEventRow, mapAuditIntegrity, mapAuditStatistics } from "./audit-row";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = (): any => supabaseClient as any;

export function createSupabaseAuditRepository(): AuditRepository {
  return {
    async listEvents(query: AuditQuery): Promise<Result<readonly AuditEvent[]>> {
      try {
        const q = normalizeAuditQuery(query);
        const { data, error } = await c().rpc("get_audit_events", {
          p_tenant_id: q.tenantId ?? null,
          p_category: q.category ?? null,
          p_severity: q.severity ?? null,
          p_event_type: q.eventType ?? null,
          p_actor_user_id: q.actorUserId ?? null,
          p_resource_type: q.resourceType ?? null,
          p_resource_id: q.resourceId ?? null,
          p_from: q.from ?? null,
          p_to: q.to ?? null,
          p_limit: q.limit ?? 50,
          p_offset: q.offset ?? 0,
        });
        if (error) return err(mapSupabaseError(error));
        const rows = Array.isArray(data) ? data : [];
        return ok(rows.map(mapAuditEventRow).filter((e): e is AuditEvent => e !== null));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async getEvent(id: EntityId): Promise<Result<AuditEvent | null>> {
      try {
        const { data, error } = await c().rpc("get_audit_event", { p_id: id });
        if (error) return err(mapSupabaseError(error));
        if (!data) return ok(null);
        const row = Array.isArray(data) ? data[0] : data;
        return ok(row ? mapAuditEventRow(row) : null);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async getStatistics(input: {
      tenantId?: EntityId | null;
      from?: string | null;
      to?: string | null;
    }): Promise<Result<AuditStatistics>> {
      try {
        const { data, error } = await c().rpc("get_audit_statistics", {
          p_tenant_id: input.tenantId ?? null,
          p_from: input.from ?? null,
          p_to: input.to ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(mapAuditStatistics(data));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async verifyChain(tenantId: EntityId | null): Promise<Result<AuditIntegritySummary>> {
      try {
        const { data, error } = await c().rpc("verify_audit_chain", { p_tenant_id: tenantId });
        if (error) return err(mapSupabaseError(error));
        return ok(mapAuditIntegrity(data));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
  };
}
