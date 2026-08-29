// ============================================================================
// BE-1.7 Turn B2 — Supabase adapter for the browser-safe NotificationRepository.
//
// Guardrails:
//   - RPC-only. No `.from("<table>").select(...)`, no direct DML.
//   - Uses browser publishable-key client via `supabaseClient` boundary.
//   - Every backend error is normalized via mapSupabaseError; raw messages
//     never reach domain callers.
//   - Never leaks Supabase-generated types into the domain — every row goes
//     through a strict mapper.
// ============================================================================

import { err, ok, type Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type { NotificationRepository } from "@/data/contracts/notification-repository";
import {
  mapNotificationDeliverySummary,
  mapNotificationInboxDetailRow,
  mapNotificationInboxItemRow,
  mapNotificationPreferenceRow,
  mapNotificationStatisticsSnapshot,
  mapNotificationTenantPolicyRow,
  mapNotificationTypeRegistryRow,
  mapNotificationUnreadCount,
  type NotificationInboxDetail,
  type NotificationInboxItem,
  type NotificationPreferenceRow,
  type NotificationStatisticsSnapshot,
  type NotificationDeliverySummary,
  type NotificationTenantPolicyRow,
  type NotificationTypeRegistryRow,
  type NotificationUnreadCount,
} from "@/domain/entities/notification-inbox";
import {
  normalizeNotificationListQuery,
  type NotificationListQuery,
} from "@/lib/notifications/dto";
import { NotificationValidationError } from "@/domain/entities/notification";
import { supabaseClient } from "@/data/client/supabase-client";
import { makeError } from "@/application/common";
import { mapSupabaseError } from "./map-supabase-error";
import { serializeGetNotificationsParams } from "./notification-rpc-params";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = (): any => supabaseClient as any;
const rows = (data: unknown): Record<string, unknown>[] =>
  Array.isArray(data) ? (data as Record<string, unknown>[]) : [];

function mapThrown(e: unknown) {
  if (e instanceof NotificationValidationError) {
    return makeError("VALIDATION_ERROR", "errors.validation_error", {
      fieldErrors: { [e.field]: e.message },
    });
  }
  return mapSupabaseError(e);
}

export function createSupabaseNotificationRepository(): NotificationRepository {
  return {
    async listInbox(
      query: NotificationListQuery,
    ): Promise<Result<readonly NotificationInboxItem[]>> {
      try {
        const norm = normalizeNotificationListQuery(query);
        const params = serializeGetNotificationsParams(norm);
        const { data, error } = await c().rpc("get_notifications", params);
        if (error) return err(mapSupabaseError(error));
        return ok(rows(data).map(mapNotificationInboxItemRow));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async getInboxItem(id: EntityId): Promise<Result<NotificationInboxDetail | null>> {
      try {
        const { data, error } = await c().rpc("get_notification_by_id", { p_id: id });
        if (error) return err(mapSupabaseError(error));
        const list = rows(data);
        if (list.length === 0) return ok(null);
        return ok(mapNotificationInboxDetailRow(list[0]));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async getUnreadCount(tenantId?: EntityId | null): Promise<Result<NotificationUnreadCount>> {
      try {
        const { data, error } = await c().rpc("get_notification_unread_count", {
          p_tenant_id: tenantId ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(mapNotificationUnreadCount(data));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async getPreferences(): Promise<Result<readonly NotificationPreferenceRow[]>> {
      try {
        const { data, error } = await c().rpc("get_notification_preferences");
        if (error) return err(mapSupabaseError(error));
        return ok(rows(data).map(mapNotificationPreferenceRow));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async getTypeRegistry(): Promise<Result<readonly NotificationTypeRegistryRow[]>> {
      try {
        const { data, error } = await c().rpc("get_notification_type_registry");
        if (error) return err(mapSupabaseError(error));
        return ok(rows(data).map(mapNotificationTypeRegistryRow));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async getTenantPolicy(tenantId: EntityId): Promise<Result<NotificationTenantPolicyRow | null>> {
      try {
        const { data, error } = await c().rpc("get_notification_tenant_policy", {
          p_tenant_id: tenantId,
        });
        if (error) return err(mapSupabaseError(error));
        if (
          !data ||
          (typeof data === "object" &&
            !Array.isArray(data) &&
            (data as Record<string, unknown>).tenant_id === null)
        ) {
          return ok(null);
        }
        return ok(mapNotificationTenantPolicyRow(data as Record<string, unknown>));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async getStatistics(
      tenantId?: EntityId | null,
    ): Promise<Result<NotificationStatisticsSnapshot>> {
      try {
        const { data, error } = await c().rpc("get_notification_statistics", {
          p_tenant_id: tenantId ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(mapNotificationStatisticsSnapshot(data));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async getDeliverySummary(id: EntityId): Promise<Result<NotificationDeliverySummary | null>> {
      try {
        const { data, error } = await c().rpc("get_notification_delivery_summary", {
          p_notification_id: id,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(mapNotificationDeliverySummary(data));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
  };
}
