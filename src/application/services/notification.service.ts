// ============================================================================
// BE-1.7 Turn B3 — NotificationService (orchestration only).
//
// Rules:
//   - No React. No Supabase. No SQL. No fetch.
//   - Normalizes DTOs, delegates to repository (which owns transport).
//   - Fail-closed: any repository error propagates upward as Result.err.
//   - Never leaks Supabase types; consumes contracts only.
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type { NotificationRepository } from "@/data/contracts/notification-repository";
import type {
  NotificationInboxWriter,
  MarkAllReadInput,
} from "@/data/contracts/notification-inbox-writer";
import {
  normalizeNotificationListQuery,
  type NotificationListQuery,
  type NormalizedNotificationListQuery,
} from "@/lib/notifications/dto";
import type {
  NotificationInboxItem,
  NotificationInboxDetail,
  NotificationStatisticsSnapshot,
  NotificationTypeRegistryRow,
  NotificationUnreadCount,
  NotificationDeliverySummary,
  NotificationTenantPolicyRow,
} from "@/domain/entities/notification-inbox";

export interface ListInboxResult {
  readonly items: readonly NotificationInboxItem[];
  readonly limit: number;
  readonly offset: number;
  readonly hasMore: boolean;
}

export class NotificationService {
  constructor(
    private readonly repo: NotificationRepository,
    private readonly writer: NotificationInboxWriter,
  ) {}

  async listInbox(query: NotificationListQuery = {}): Promise<Result<ListInboxResult>> {
    const norm: NormalizedNotificationListQuery = normalizeNotificationListQuery(query);
    const r = await this.repo.listInbox(query);
    if (!r.ok) return r;
    const items = r.value;
    return {
      ok: true,
      value: {
        items,
        limit: norm.limit,
        offset: norm.offset,
        // The RPC returns up to `limit` rows; when full page returned, more may exist.
        hasMore: items.length >= norm.limit,
      },
    };
  }

  getInboxItem(id: EntityId): Promise<Result<NotificationInboxDetail | null>> {
    return this.repo.getInboxItem(id);
  }

  getUnreadCount(tenantId?: EntityId | null): Promise<Result<NotificationUnreadCount>> {
    return this.repo.getUnreadCount(tenantId ?? null);
  }

  getStatistics(tenantId?: EntityId | null): Promise<Result<NotificationStatisticsSnapshot>> {
    return this.repo.getStatistics(tenantId ?? null);
  }

  getTypeRegistry(): Promise<Result<readonly NotificationTypeRegistryRow[]>> {
    return this.repo.getTypeRegistry();
  }

  getTenantPolicy(tenantId: EntityId): Promise<Result<NotificationTenantPolicyRow | null>> {
    return this.repo.getTenantPolicy(tenantId);
  }

  getDeliverySummary(id: EntityId): Promise<Result<NotificationDeliverySummary | null>> {
    return this.repo.getDeliverySummary(id);
  }

  markRead(id: EntityId): Promise<Result<void>> {
    return this.writer.markRead(id);
  }
  markUnread(id: EntityId): Promise<Result<void>> {
    return this.writer.markUnread(id);
  }
  archive(id: EntityId): Promise<Result<void>> {
    return this.writer.archive(id);
  }
  unarchive(id: EntityId): Promise<Result<void>> {
    return this.writer.unarchive(id);
  }
  markAllRead(input?: MarkAllReadInput): Promise<Result<number>> {
    return this.writer.markAllRead(input);
  }

  archiveBulk(ids: readonly EntityId[]): Promise<Result<number>> {
    if (!Array.isArray(ids) || ids.length === 0) {
      return Promise.resolve({ ok: true, value: 0 });
    }
    // Deduplicate to avoid double-counting.
    const dedup = Array.from(new Set(ids));
    return this.writer.archiveBulk(dedup);
  }
}
