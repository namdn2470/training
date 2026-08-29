// ============================================================================
// BE-1.7 Turn B2 — Serializers translating validated DTOs / normalized queries
// into the exact parameter shape each SECURITY DEFINER RPC expects.
// ============================================================================

import type { EntityId } from "@/domain/common/ids";
import type {
  NormalizedNotificationListQuery,
  UpsertPreferenceCommand,
} from "@/lib/notifications/dto";

export interface GetNotificationsRpcParams {
  readonly p_tenant_id: EntityId | null;
  readonly p_category: string | null;
  readonly p_severity: string | null;
  readonly p_priority: string | null;
  readonly p_is_read: boolean | null;
  readonly p_is_archived: boolean | null;
  readonly p_status: string | null;
  readonly p_from: string | null;
  readonly p_to: string | null;
  readonly p_limit: number;
  readonly p_offset: number;
}

export function serializeGetNotificationsParams(
  q: NormalizedNotificationListQuery,
): GetNotificationsRpcParams {
  // includeArchived=true → null (any); false → false (hide archived)
  const isArchived = q.includeArchived ? null : false;
  // unreadOnly=true → is_read=false ; false → null (any)
  const isRead = q.unreadOnly ? false : null;
  return Object.freeze<GetNotificationsRpcParams>({
    p_tenant_id: q.tenantId,
    p_category: q.category,
    p_severity: q.severity,
    p_priority: q.priority,
    p_is_read: isRead,
    p_is_archived: isArchived,
    p_status: q.status,
    p_from: q.since,
    p_to: q.until,
    p_limit: q.limit,
    p_offset: q.offset,
  });
}

export interface UpsertPreferenceRpcParams {
  readonly p_tenant_id: EntityId | null;
  readonly p_notification_key: string | null;
  readonly p_notification_category: string | null;
  readonly p_in_app_enabled: boolean;
  readonly p_email_enabled: boolean;
  readonly p_sms_enabled: boolean;
  readonly p_push_enabled: boolean;
  readonly p_digest_mode: string;
  readonly p_quiet_hours_enabled: boolean;
  readonly p_quiet_hours_start: string | null;
  readonly p_quiet_hours_end: string | null;
  readonly p_timezone_name: string;
}

export function serializeUpsertPreferenceParams(
  cmd: UpsertPreferenceCommand,
): UpsertPreferenceRpcParams {
  return Object.freeze<UpsertPreferenceRpcParams>({
    p_tenant_id: cmd.tenantId,
    p_notification_key: cmd.typeKey,
    p_notification_category: cmd.category,
    p_in_app_enabled: cmd.channelInApp,
    p_email_enabled: cmd.channelEmail,
    p_sms_enabled: cmd.channelSms,
    p_push_enabled: cmd.channelPush,
    p_digest_mode: cmd.digestMode,
    p_quiet_hours_enabled: cmd.quietHoursEnabled,
    p_quiet_hours_start: cmd.quietHoursStart,
    p_quiet_hours_end: cmd.quietHoursEnd,
    p_timezone_name: cmd.quietHoursTimezone ?? "Asia/Ho_Chi_Minh",
  });
}
