import { supabaseClient } from "@/data/client/supabase-client";
import type {
  AuditAdminRepository,
  AuditEventFilters,
  AuditEventPageResult,
  AuditEventRowRecord,
  AuditExportRequestCreateInput,
  AuditExportRequestRecord,
  AuditExportRequestResolveInput,
  AuditExportStatus,
  AuditRetentionPolicyRecord,
  AuditRetentionPolicyUpsertInput,
} from "@/data/contracts/audit-admin-repository";

const EVENT_COLUMNS =
  "id, occurred_at, event_type, event_category, action, outcome, severity, actor_display_name_snapshot, actor_auth_user_id, actor_type, resource_type, resource_id, resource_name_snapshot, change_summary, request_route, request_method, metadata, before_json, after_json, tenant_id, correlation_id";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- adapter-only untyped access to raw Data API
const c = (): any => supabaseClient as any;

export function createSupabaseAuditAdminRepository(): AuditAdminRepository {
  return {
    async listRetentionPolicies(): Promise<AuditRetentionPolicyRecord[]> {
      const { data, error } = await c()
        .from("audit_retention_policies")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as AuditRetentionPolicyRecord[];
    },

    async retentionPolicyUpsert(input: AuditRetentionPolicyUpsertInput): Promise<void> {
      const { error } = await c().rpc("audit_retention_policy_upsert", {
        p_id: input.id,
        p_tenant_id: input.tenantId,
        p_event_category: input.eventCategory,
        p_min_retention_days: input.minRetentionDays,
        p_legal_hold: input.legalHold,
        p_status: input.status,
        p_description: input.description,
      });
      if (error) throw error;
    },

    async retentionPolicyDelete(id: string): Promise<void> {
      const { error } = await c().rpc("audit_retention_policy_delete", { p_id: id });
      if (error) throw error;
    },

    async listExportRequests(
      statusFilter: AuditExportStatus | "ALL",
    ): Promise<AuditExportRequestRecord[]> {
      let q = c()
        .from("audit_export_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (statusFilter !== "ALL") q = q.eq("status", statusFilter);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as AuditExportRequestRecord[];
    },

    async exportRequestCreate(input: AuditExportRequestCreateInput): Promise<void> {
      const { error } = await c().rpc("audit_export_request_create", {
        p_tenant_id: input.tenantId,
        p_reason: input.reason,
        p_filter: input.filter,
      });
      if (error) throw error;
    },

    async exportRequestResolve(input: AuditExportRequestResolveInput): Promise<void> {
      const { error } = await c().rpc("audit_export_request_resolve", {
        p_id: input.id,
        p_new_status: input.newStatus,
        p_notes: input.notes,
      });
      if (error) throw error;
    },

    async listEventsPage(
      filters: AuditEventFilters,
      page: number,
      pageSize: number,
    ): Promise<AuditEventPageResult> {
      const fromIdx = (page - 1) * pageSize;
      const toIdx = fromIdx + pageSize - 1;
      let q = c()
        .from("audit_events")
        .select(EVENT_COLUMNS, { count: "exact" })
        .order("occurred_at", { ascending: false })
        .range(fromIdx, toIdx);
      q = applyEventFilters(q, filters);
      const { data, error, count } = await q;
      if (error) throw error;
      return {
        rows: (data ?? []) as AuditEventRowRecord[],
        total: count ?? 0,
      };
    },

    async fetchAllEvents(
      filters: AuditEventFilters,
      maxRows: number,
    ): Promise<AuditEventRowRecord[]> {
      const pageSize = 1000;
      const out: AuditEventRowRecord[] = [];
      for (let page = 0; page * pageSize < maxRows; page++) {
        const fromIdx = page * pageSize;
        const toIdx = Math.min(fromIdx + pageSize - 1, maxRows - 1);
        let q = c()
          .from("audit_events")
          .select(EVENT_COLUMNS)
          .order("occurred_at", { ascending: false })
          .range(fromIdx, toIdx);
        q = applyEventFilters(q, filters);
        const { data, error } = await q;
        if (error) throw error;
        const batch = (data ?? []) as AuditEventRowRecord[];
        out.push(...batch);
        if (batch.length < pageSize) break;
      }
      return out;
    },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- adapter-only helper typed against raw builder
function applyEventFilters(q: any, filters: AuditEventFilters): any {
  if (filters.from) q = q.gte("occurred_at", filters.from);
  if (filters.to) q = q.lte("occurred_at", filters.to);
  if (filters.actor) q = q.ilike("actor_display_name_snapshot", `%${filters.actor}%`);
  if (filters.action) q = q.ilike("action", `%${filters.action}%`);
  if (filters.category) q = q.eq("event_category", filters.category);
  if (filters.outcome) q = q.eq("outcome", filters.outcome);
  return q;
}
