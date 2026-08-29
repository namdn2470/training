// ============================================================================
// BE-1.7 Turn B3 — Notification query-key registry.
//
// Every key is scoped by BOTH `userId` (personal inbox) and `tenantId`
// (tenant isolation) so cache never leaks between accounts or tenants and
// tenant switches produce fresh keys deterministically.
// ============================================================================

import type { QueryKey } from "./query-key-types";
import { canonicalize } from "./query-key-utils";
import type {
  NotificationListQuery,
  NormalizedNotificationListQuery,
} from "@/lib/notifications/dto";
import { normalizeNotificationListQuery } from "@/lib/notifications/dto";

const ROOT = "notifications" as const;

function userScope(userId: string | null | undefined): string {
  return userId && userId.length > 0 ? userId : "anon";
}

function tenantScope(tenantId: string | null | undefined): string {
  return tenantId && tenantId.length > 0 ? tenantId : "all";
}

function inboxFilters(
  q: NormalizedNotificationListQuery,
): Record<string, string | number | boolean | null> {
  return {
    category: q.category,
    severity: q.severity,
    priority: q.priority,
    status: q.status,
    unreadOnly: q.unreadOnly,
    includeArchived: q.includeArchived,
    since: q.since,
    until: q.until,
    limit: q.limit,
    offset: q.offset,
  };
}

export const notificationQueryKeys = {
  all: [ROOT] as const satisfies QueryKey,

  user: (userId: string | null | undefined): QueryKey => [ROOT, "u", userScope(userId)] as const,

  scope: (userId: string | null | undefined, tenantId: string | null | undefined): QueryKey =>
    [ROOT, "u", userScope(userId), "t", tenantScope(tenantId)] as const,

  inbox: (userId: string | null | undefined, query: NotificationListQuery = {}): QueryKey => {
    const q = normalizeNotificationListQuery(query);
    return [
      ROOT,
      "u",
      userScope(userId),
      "t",
      tenantScope(q.tenantId),
      "inbox",
      canonicalize(inboxFilters(q)),
    ] as const;
  },

  detail: (userId: string | null | undefined, id: string): QueryKey =>
    [ROOT, "u", userScope(userId), "detail", id] as const,

  unreadCount: (userId: string | null | undefined, tenantId: string | null | undefined): QueryKey =>
    [ROOT, "u", userScope(userId), "t", tenantScope(tenantId), "unread-count"] as const,

  preferences: (userId: string | null | undefined): QueryKey =>
    [ROOT, "u", userScope(userId), "preferences"] as const,

  statistics: (userId: string | null | undefined, tenantId: string | null | undefined): QueryKey =>
    [ROOT, "u", userScope(userId), "t", tenantScope(tenantId), "statistics"] as const,

  registry: (userId: string | null | undefined): QueryKey =>
    [ROOT, "u", userScope(userId), "registry"] as const,

  tenantPolicy: (userId: string | null | undefined, tenantId: string): QueryKey =>
    [ROOT, "u", userScope(userId), "t", tenantScope(tenantId), "tenant-policy"] as const,

  deliverySummary: (userId: string | null | undefined, id: string): QueryKey =>
    [ROOT, "u", userScope(userId), "delivery-summary", id] as const,
} as const;
