// ============================================================================
// BE-1.7 Turn B2 — In-memory mock NotificationRepository for tests / dev only.
// Never used in production (RepositoryProvider fails closed in `production`).
// ============================================================================

import { ok, type Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type { NotificationRepository } from "@/data/contracts/notification-repository";
import type {
  NotificationInboxDetail,
  NotificationInboxItem,
  NotificationPreferenceRow,
  NotificationStatisticsSnapshot,
  NotificationDeliverySummary,
  NotificationTenantPolicyRow,
  NotificationTypeRegistryRow,
  NotificationUnreadCount,
} from "@/domain/entities/notification-inbox";
import {
  normalizeNotificationListQuery,
  type NotificationListQuery,
} from "@/lib/notifications/dto";

export interface MockNotificationFixture {
  readonly inbox?: readonly NotificationInboxItem[];
  readonly details?: readonly NotificationInboxDetail[];
  readonly preferences?: readonly NotificationPreferenceRow[];
  readonly registry?: readonly NotificationTypeRegistryRow[];
  readonly tenantPolicies?: readonly NotificationTenantPolicyRow[];
  readonly statistics?: NotificationStatisticsSnapshot;
  readonly deliverySummaries?: readonly NotificationDeliverySummary[];
}

export function createMockNotificationRepository(
  fixture: MockNotificationFixture = {},
): NotificationRepository {
  const inbox = fixture.inbox ?? [];
  const details = fixture.details ?? [];
  const preferences = fixture.preferences ?? [];
  const registry = fixture.registry ?? [];
  const policies = fixture.tenantPolicies ?? [];
  const stats: NotificationStatisticsSnapshot =
    fixture.statistics ??
    Object.freeze({
      total: 0,
      byStatus: Object.freeze({}),
      byCategory: Object.freeze({}),
      bySeverity: Object.freeze({}),
    });
  const deliverySummaries = fixture.deliverySummaries ?? [];

  return {
    async listInbox(
      query: NotificationListQuery,
    ): Promise<Result<readonly NotificationInboxItem[]>> {
      const q = normalizeNotificationListQuery(query);
      let filtered = inbox.slice();
      if (q.tenantId) filtered = filtered.filter((n) => n.tenantId === q.tenantId);
      if (q.category) filtered = filtered.filter((n) => n.category === q.category);
      if (q.severity) filtered = filtered.filter((n) => n.severity === q.severity);
      if (q.priority) filtered = filtered.filter((n) => n.priority === q.priority);
      if (q.status) filtered = filtered.filter((n) => n.status === q.status);
      if (q.unreadOnly) filtered = filtered.filter((n) => !n.isRead);
      if (!q.includeArchived) filtered = filtered.filter((n) => !n.isArchived);
      if (q.since) filtered = filtered.filter((n) => n.createdAt >= q.since!);
      if (q.until) filtered = filtered.filter((n) => n.createdAt <= q.until!);
      filtered.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
      return ok(filtered.slice(q.offset, q.offset + q.limit));
    },
    async getInboxItem(id: EntityId) {
      return ok(details.find((d) => d.notificationId === id) ?? null);
    },
    async getUnreadCount(tenantId?: EntityId | null): Promise<Result<NotificationUnreadCount>> {
      const count = inbox
        .filter((n) => !n.isRead && !n.isArchived)
        .filter((n) => (tenantId == null ? true : n.tenantId === tenantId)).length;
      return ok({ count });
    },
    async getPreferences() {
      return ok(preferences);
    },
    async getTypeRegistry() {
      return ok(registry);
    },
    async getTenantPolicy(tenantId: EntityId) {
      return ok(policies.find((p) => p.tenantId === tenantId) ?? null);
    },
    async getStatistics() {
      return ok(stats);
    },
    async getDeliverySummary(id: EntityId) {
      return ok(deliverySummaries.find((d) => d.notificationId === id) ?? null);
    },
  };
}
