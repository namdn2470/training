/**
 * AuditAdminRepository — admin surface for audit retention policies, export
 * requests, and paginated raw event browsing. Separate from `AuditRepository`
 * (domain-mapped, RPC-only reads) because the admin UI consumes raw rows and
 * write RPCs that never surface in domain-mapped read paths.
 */

export type AuditRetentionStatus = "ACTIVE" | "ARCHIVED" | "LEGAL_HOLD" | "EXPIRED";
export type AuditEventCategory =
  | "API"
  | "AUTH"
  | "AUTHORIZATION"
  | "CONFIGURATION"
  | "DATA"
  | "INTEGRATION"
  | "ORGANIZATION"
  | "RBAC"
  | "SECURITY"
  | "SYSTEM";
export type AuditExportStatus =
  "REQUESTED" | "APPROVED" | "REJECTED" | "COMPLETED" | "FAILED" | "CANCELLED";

export interface AuditRetentionPolicyRecord {
  id: string;
  tenant_id: string | null;
  event_category: string;
  min_retention_days: number;
  legal_hold: boolean;
  status: string;
  description: string | null;
  created_at: string | null;
}

export interface AuditExportRequestRecord {
  id: string;
  tenant_id: string | null;
  status: string;
  reason: string | null;
  notes: string | null;
  resolved_at: string | null;
  created_at: string | null;
}

export interface AuditRetentionPolicyUpsertInput {
  id: string | null;
  tenantId: string;
  eventCategory: AuditEventCategory;
  minRetentionDays: number;
  legalHold: boolean;
  status: AuditRetentionStatus;
  description: string;
}

export interface AuditExportRequestCreateInput {
  tenantId: string;
  reason: string;
  filter: Record<string, unknown>;
}

export interface AuditExportRequestResolveInput {
  id: string;
  newStatus: AuditExportStatus;
  notes: string;
}

export type AuditEventFilters = {
  from?: string | null;
  to?: string | null;
  actor?: string | null;
  action?: string | null;
  category?: string | null;
  outcome?: string | null;
};

export interface AuditEventRowRecord {
  id: string;
  occurred_at: string;
  event_type: string;
  event_category: string;
  action: string;
  outcome: string;
  severity: string;
  actor_display_name_snapshot: string | null;
  actor_auth_user_id: string | null;
  actor_type: string;
  resource_type: string | null;
  resource_id: string | null;
  resource_name_snapshot: string | null;
  change_summary: string | null;
  request_route: string | null;
  request_method: string | null;
  metadata: unknown;
  before_json: unknown;
  after_json: unknown;
  tenant_id: string | null;
  correlation_id: string | null;
  [key: string]: unknown;
}

export interface AuditEventPageResult {
  rows: AuditEventRowRecord[];
  total: number;
}

export interface AuditAdminRepository {
  listRetentionPolicies(): Promise<AuditRetentionPolicyRecord[]>;
  retentionPolicyUpsert(input: AuditRetentionPolicyUpsertInput): Promise<void>;
  retentionPolicyDelete(id: string): Promise<void>;

  listExportRequests(statusFilter: AuditExportStatus | "ALL"): Promise<AuditExportRequestRecord[]>;
  exportRequestCreate(input: AuditExportRequestCreateInput): Promise<void>;
  exportRequestResolve(input: AuditExportRequestResolveInput): Promise<void>;

  listEventsPage(
    filters: AuditEventFilters,
    page: number,
    pageSize: number,
  ): Promise<AuditEventPageResult>;
  fetchAllEvents(filters: AuditEventFilters, maxRows: number): Promise<AuditEventRowRecord[]>;
}
