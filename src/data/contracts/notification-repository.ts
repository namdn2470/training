// ============================================================================
// BE-1.7 Turn B2 — Browser-safe read repository for notifications.
//
// Access model: current-user inbox reads + registry lookups. Every method is
// backed by a SECURITY DEFINER RPC. No direct table reads, no `select("*")`,
// no service-role usage. Runtime instances are wired by the RepositoryProvider.
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type {
  NotificationInboxItem,
  NotificationInboxDetail,
  NotificationPreferenceRow,
  NotificationTenantPolicyRow,
  NotificationTypeRegistryRow,
  NotificationStatisticsSnapshot,
  NotificationDeliverySummary,
  NotificationUnreadCount,
} from "@/domain/entities/notification-inbox";
import type { NotificationListQuery } from "@/lib/notifications/dto";

export interface NotificationRepository {
  listInbox(query: NotificationListQuery): Promise<Result<readonly NotificationInboxItem[]>>;
  getInboxItem(id: EntityId): Promise<Result<NotificationInboxDetail | null>>;
  getUnreadCount(tenantId?: EntityId | null): Promise<Result<NotificationUnreadCount>>;
  getPreferences(): Promise<Result<readonly NotificationPreferenceRow[]>>;
  getTypeRegistry(): Promise<Result<readonly NotificationTypeRegistryRow[]>>;
  getTenantPolicy(tenantId: EntityId): Promise<Result<NotificationTenantPolicyRow | null>>;
  getStatistics(tenantId?: EntityId | null): Promise<Result<NotificationStatisticsSnapshot>>;
  getDeliverySummary(id: EntityId): Promise<Result<NotificationDeliverySummary | null>>;
}
