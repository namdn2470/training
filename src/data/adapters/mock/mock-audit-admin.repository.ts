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

export function createMockAuditAdminRepository(): AuditAdminRepository {
  const policies: AuditRetentionPolicyRecord[] = [];
  const requests: AuditExportRequestRecord[] = [];
  const events: AuditEventRowRecord[] = [];
  return {
    async listRetentionPolicies() {
      return policies.slice();
    },
    async retentionPolicyUpsert(input: AuditRetentionPolicyUpsertInput) {
      const idx = input.id ? policies.findIndex((p) => p.id === input.id) : -1;
      const row: AuditRetentionPolicyRecord = {
        id: input.id ?? `pol_${policies.length + 1}`,
        tenant_id: input.tenantId,
        event_category: input.eventCategory,
        min_retention_days: input.minRetentionDays,
        legal_hold: input.legalHold,
        status: input.status,
        description: input.description,
        created_at: new Date().toISOString(),
      };
      if (idx >= 0) policies[idx] = row;
      else policies.unshift(row);
    },
    async retentionPolicyDelete(id: string) {
      const idx = policies.findIndex((p) => p.id === id);
      if (idx >= 0) policies.splice(idx, 1);
    },
    async listExportRequests(statusFilter: AuditExportStatus | "ALL") {
      return statusFilter === "ALL"
        ? requests.slice()
        : requests.filter((r) => r.status === statusFilter);
    },
    async exportRequestCreate(input: AuditExportRequestCreateInput) {
      requests.unshift({
        id: `req_${requests.length + 1}`,
        tenant_id: input.tenantId,
        status: "REQUESTED",
        reason: input.reason,
        notes: null,
        resolved_at: null,
        created_at: new Date().toISOString(),
      });
    },
    async exportRequestResolve(input: AuditExportRequestResolveInput) {
      const row = requests.find((r) => r.id === input.id);
      if (!row) return;
      row.status = input.newStatus;
      row.notes = input.notes;
      row.resolved_at = new Date().toISOString();
    },
    async listEventsPage(
      _filters: AuditEventFilters,
      _page: number,
      _pageSize: number,
    ): Promise<AuditEventPageResult> {
      return { rows: events.slice(), total: events.length };
    },
    async fetchAllEvents(_filters: AuditEventFilters, _maxRows: number) {
      return events.slice();
    },
  };
}
