// ============================================================================
// BE-1.7 Turn B2 — Inbox-facing DTOs.
//
// These DTOs describe the SHAPE returned by the current-user notification RPCs
// (`get_notifications`, `get_notification_by_id`, `get_notification_unread_count`,
//  `get_notification_statistics`, `get_notification_delivery_summary`) and the
// rows exposed by `get_notification_preferences` /
// `get_notification_tenant_policy` / `get_notification_type_registry`.
//
// They intentionally use RPC-native column names (notification_key, is_read,
// is_archived) instead of the aspirational B1 envelope shape, so adapters can
// pass rows through a strict mapper without renaming or reshaping.
// ============================================================================

import type { EntityId } from "@/domain/common/ids";
import {
  isNotificationCategory,
  isNotificationChannel,
  isNotificationDeliveryStatus,
  isNotificationDigestMode,
  isNotificationPriority,
  isNotificationSeverity,
  isNotificationStatus,
  NotificationMappingError,
  type NotificationCategory,
  type NotificationChannel,
  type NotificationDeliveryStatus,
  type NotificationDigestMode,
  type NotificationPriority,
  type NotificationSeverity,
  type NotificationStatus,
} from "./notification";

type Row = Readonly<Record<string, unknown>>;

// ---------------- Small row helpers (kept local; no cross-file leakage) ----

function req(row: Row, key: string): unknown {
  if (!(key in row)) throw new NotificationMappingError(`missing column "${key}"`);
  return row[key];
}
function reqString(row: Row, key: string): string {
  const v = req(row, key);
  if (typeof v !== "string") throw new NotificationMappingError(`column "${key}" must be string`);
  return v;
}
function optString(row: Row, key: string): string | null {
  const v = row[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== "string")
    throw new NotificationMappingError(`column "${key}" must be string|null`);
  return v;
}
function reqBool(row: Row, key: string): boolean {
  const v = req(row, key);
  if (typeof v !== "boolean") throw new NotificationMappingError(`column "${key}" must be boolean`);
  return v;
}
function optBool(row: Row, key: string): boolean | null {
  const v = row[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== "boolean")
    throw new NotificationMappingError(`column "${key}" must be boolean|null`);
  return v;
}
function reqNumber(row: Row, key: string): number {
  const v = req(row, key);
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new NotificationMappingError(`column "${key}" must be number`);
  }
  return v;
}
function optNumber(row: Row, key: string): number | null {
  const v = row[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new NotificationMappingError(`column "${key}" must be number|null`);
  }
  return v;
}
function reqEnum<T extends string>(row: Row, key: string, g: (v: unknown) => v is T): T {
  const v = req(row, key);
  if (!g(v))
    throw new NotificationMappingError(`column "${key}" has invalid enum value: ${String(v)}`);
  return v;
}
function optEnum<T extends string>(row: Row, key: string, g: (v: unknown) => v is T): T | null {
  const v = row[key];
  if (v === null || v === undefined) return null;
  if (!g(v))
    throw new NotificationMappingError(`column "${key}" has invalid enum value: ${String(v)}`);
  return v;
}

// ==================== Inbox list item ====================

export interface NotificationInboxItem {
  readonly notificationId: EntityId;
  readonly tenantId: EntityId | null;
  readonly notificationKey: string;
  readonly category: NotificationCategory;
  readonly severity: NotificationSeverity;
  readonly priority: NotificationPriority;
  readonly status: NotificationStatus;
  readonly renderedTitle: string | null;
  readonly renderedShortBody: string | null;
  readonly renderedActionLabel: string | null;
  readonly renderedActionUrl: string | null;
  readonly locale: string;
  readonly createdAt: string;
  readonly expiresAt: string | null;
  readonly isRead: boolean;
  readonly readAt: string | null;
  readonly isArchived: boolean;
  readonly archivedAt: string | null;
  readonly correlationId: EntityId | null;
}

export function mapNotificationInboxItemRow(row: Row): NotificationInboxItem {
  return Object.freeze<NotificationInboxItem>({
    notificationId: reqString(row, "notification_id") as EntityId,
    tenantId: optString(row, "tenant_id") as EntityId | null,
    notificationKey: reqString(row, "notification_key"),
    category: reqEnum(row, "category", isNotificationCategory),
    severity: reqEnum(row, "severity", isNotificationSeverity),
    priority: reqEnum(row, "priority", isNotificationPriority),
    status: reqEnum(row, "status", isNotificationStatus),
    renderedTitle: optString(row, "rendered_title"),
    renderedShortBody: optString(row, "rendered_short_body"),
    renderedActionLabel: optString(row, "rendered_action_label"),
    renderedActionUrl: optString(row, "rendered_action_url"),
    locale: reqString(row, "locale"),
    createdAt: reqString(row, "created_at"),
    expiresAt: optString(row, "expires_at"),
    isRead: reqBool(row, "is_read"),
    readAt: optString(row, "read_at"),
    isArchived: reqBool(row, "is_archived"),
    archivedAt: optString(row, "archived_at"),
    correlationId: optString(row, "correlation_id") as EntityId | null,
  });
}

// ==================== Inbox detail ====================

export interface NotificationInboxDetail {
  readonly notificationId: EntityId;
  readonly tenantId: EntityId | null;
  readonly notificationKey: string;
  readonly category: NotificationCategory;
  readonly severity: NotificationSeverity;
  readonly priority: NotificationPriority;
  readonly status: NotificationStatus;
  readonly renderedTitle: string | null;
  readonly renderedBody: string | null;
  readonly renderedShortBody: string | null;
  readonly renderedActionLabel: string | null;
  readonly renderedActionUrl: string | null;
  readonly locale: string;
  readonly createdAt: string;
  readonly expiresAt: string | null;
  readonly isRead: boolean;
  readonly isArchived: boolean;
  readonly correlationId: EntityId | null;
}

export function mapNotificationInboxDetailRow(row: Row): NotificationInboxDetail {
  return Object.freeze<NotificationInboxDetail>({
    notificationId: reqString(row, "notification_id") as EntityId,
    tenantId: optString(row, "tenant_id") as EntityId | null,
    notificationKey: reqString(row, "notification_key"),
    category: reqEnum(row, "category", isNotificationCategory),
    severity: reqEnum(row, "severity", isNotificationSeverity),
    priority: reqEnum(row, "priority", isNotificationPriority),
    status: reqEnum(row, "status", isNotificationStatus),
    renderedTitle: optString(row, "rendered_title"),
    renderedBody: optString(row, "rendered_body"),
    renderedShortBody: optString(row, "rendered_short_body"),
    renderedActionLabel: optString(row, "rendered_action_label"),
    renderedActionUrl: optString(row, "rendered_action_url"),
    locale: reqString(row, "locale"),
    createdAt: reqString(row, "created_at"),
    expiresAt: optString(row, "expires_at"),
    isRead: reqBool(row, "is_read"),
    isArchived: reqBool(row, "is_archived"),
    correlationId: optString(row, "correlation_id") as EntityId | null,
  });
}

// ==================== Preference row (matches DB shape) ====================

export interface NotificationPreferenceRow {
  readonly id: EntityId;
  readonly tenantId: EntityId | null;
  readonly userId: EntityId;
  readonly notificationCategory: NotificationCategory | null;
  readonly notificationKey: string | null;
  readonly inAppEnabled: boolean;
  readonly emailEnabled: boolean;
  readonly smsEnabled: boolean;
  readonly pushEnabled: boolean;
  readonly digestMode: NotificationDigestMode;
  readonly quietHoursEnabled: boolean;
  readonly quietHoursStart: string | null;
  readonly quietHoursEnd: string | null;
  readonly timezoneName: string;
  readonly allowUrgentBypass: boolean;
  readonly allowMandatoryOverride: boolean;
  readonly updatedAt: string;
  readonly rowVersion: number;
}

export function mapNotificationPreferenceRow(row: Row): NotificationPreferenceRow {
  return Object.freeze<NotificationPreferenceRow>({
    id: reqString(row, "id") as EntityId,
    tenantId: optString(row, "tenant_id") as EntityId | null,
    userId: reqString(row, "user_id") as EntityId,
    notificationCategory: optEnum(row, "notification_category", isNotificationCategory),
    notificationKey: optString(row, "notification_key"),
    inAppEnabled: reqBool(row, "in_app_enabled"),
    emailEnabled: reqBool(row, "email_enabled"),
    smsEnabled: reqBool(row, "sms_enabled"),
    pushEnabled: reqBool(row, "push_enabled"),
    digestMode: reqEnum(row, "digest_mode", isNotificationDigestMode),
    quietHoursEnabled: reqBool(row, "quiet_hours_enabled"),
    quietHoursStart: optString(row, "quiet_hours_start"),
    quietHoursEnd: optString(row, "quiet_hours_end"),
    timezoneName: reqString(row, "timezone_name"),
    allowUrgentBypass: reqBool(row, "allow_urgent_bypass"),
    allowMandatoryOverride: reqBool(row, "allow_mandatory_override"),
    updatedAt: reqString(row, "updated_at"),
    rowVersion: reqNumber(row, "row_version"),
  });
}

// ==================== Tenant policy row (matches DB shape) ====================

export interface NotificationTenantPolicyRow {
  readonly id: EntityId;
  readonly tenantId: EntityId;
  readonly defaultInAppEnabled: boolean;
  readonly defaultEmailEnabled: boolean;
  readonly defaultSmsEnabled: boolean;
  readonly defaultPushEnabled: boolean;
  readonly allowEmail: boolean;
  readonly allowSms: boolean;
  readonly allowPush: boolean;
  readonly defaultTimezoneName: string;
  readonly defaultLocale: string;
  readonly quietHoursDefaultEnabled: boolean;
  readonly quietHoursStart: string | null;
  readonly quietHoursEnd: string | null;
  readonly urgentBypassQuietHours: boolean;
  readonly criticalBypassQuietHours: boolean;
  readonly maxNotificationsPerUserPerHour: number;
  readonly maxExternalDeliveriesPerUserPerHour: number;
  readonly digestEnabled: boolean;
  readonly defaultDigestMode: NotificationDigestMode;
  readonly updatedAt: string;
  readonly rowVersion: number;
}

export function mapNotificationTenantPolicyRow(row: Row): NotificationTenantPolicyRow {
  return Object.freeze<NotificationTenantPolicyRow>({
    id: reqString(row, "id") as EntityId,
    tenantId: reqString(row, "tenant_id") as EntityId,
    defaultInAppEnabled: reqBool(row, "default_in_app_enabled"),
    defaultEmailEnabled: reqBool(row, "default_email_enabled"),
    defaultSmsEnabled: reqBool(row, "default_sms_enabled"),
    defaultPushEnabled: reqBool(row, "default_push_enabled"),
    allowEmail: reqBool(row, "allow_email"),
    allowSms: reqBool(row, "allow_sms"),
    allowPush: reqBool(row, "allow_push"),
    defaultTimezoneName: reqString(row, "default_timezone_name"),
    defaultLocale: reqString(row, "default_locale"),
    quietHoursDefaultEnabled: reqBool(row, "quiet_hours_default_enabled"),
    quietHoursStart: optString(row, "quiet_hours_start"),
    quietHoursEnd: optString(row, "quiet_hours_end"),
    urgentBypassQuietHours: reqBool(row, "urgent_bypass_quiet_hours"),
    criticalBypassQuietHours: reqBool(row, "critical_bypass_quiet_hours"),
    maxNotificationsPerUserPerHour: reqNumber(row, "max_notifications_per_user_per_hour"),
    maxExternalDeliveriesPerUserPerHour: reqNumber(
      row,
      "max_external_deliveries_per_user_per_hour",
    ),
    digestEnabled: reqBool(row, "digest_enabled"),
    defaultDigestMode: reqEnum(row, "default_digest_mode", isNotificationDigestMode),
    updatedAt: reqString(row, "updated_at"),
    rowVersion: reqNumber(row, "row_version"),
  });
}

// ==================== Type registry row (matches DB shape) ====================

export interface NotificationTypeRegistryRow {
  readonly id: EntityId;
  readonly notificationKey: string;
  readonly notificationName: string;
  readonly notificationVersion: number;
  readonly category: NotificationCategory;
  readonly defaultSeverity: NotificationSeverity;
  readonly defaultPriority: NotificationPriority;
  readonly defaultChannels: readonly NotificationChannel[];
  readonly mandatoryChannels: readonly NotificationChannel[];
  readonly isActive: boolean;
  readonly isMandatory: boolean;
  readonly allowsUserOptOut: boolean;
  readonly supportsDigest: boolean;
  readonly updatedAt: string;
}

function reqChannelArray(row: Row, key: string): readonly NotificationChannel[] {
  const v = req(row, key);
  if (!Array.isArray(v)) throw new NotificationMappingError(`column "${key}" must be array`);
  for (const c of v) {
    if (!isNotificationChannel(c)) {
      throw new NotificationMappingError(`column "${key}" contains invalid channel: ${String(c)}`);
    }
  }
  return Object.freeze([...(v as NotificationChannel[])]);
}

export function mapNotificationTypeRegistryRow(row: Row): NotificationTypeRegistryRow {
  return Object.freeze<NotificationTypeRegistryRow>({
    id: reqString(row, "id") as EntityId,
    notificationKey: reqString(row, "notification_key"),
    notificationName: reqString(row, "notification_name"),
    notificationVersion: reqNumber(row, "notification_version"),
    category: reqEnum(row, "category", isNotificationCategory),
    defaultSeverity: reqEnum(row, "default_severity", isNotificationSeverity),
    defaultPriority: reqEnum(row, "default_priority", isNotificationPriority),
    defaultChannels: reqChannelArray(row, "default_channels"),
    mandatoryChannels: reqChannelArray(row, "mandatory_channels"),
    isActive: reqBool(row, "is_active"),
    isMandatory: reqBool(row, "is_mandatory"),
    allowsUserOptOut: reqBool(row, "allows_user_opt_out"),
    supportsDigest: reqBool(row, "supports_digest"),
    updatedAt: reqString(row, "updated_at"),
  });
}

// ==================== Statistics snapshot ====================

export interface NotificationStatisticsSnapshot {
  readonly total: number;
  readonly byStatus: Readonly<Record<string, number>>;
  readonly byCategory: Readonly<Record<string, number>>;
  readonly bySeverity: Readonly<Record<string, number>>;
}

function toNumberMap(v: unknown, field: string): Readonly<Record<string, number>> {
  if (v === null || v === undefined) return Object.freeze({});
  if (typeof v !== "object" || Array.isArray(v)) {
    throw new NotificationMappingError(`${field} must be JSON object`);
  }
  const out: Record<string, number> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (typeof val === "number" && Number.isFinite(val)) out[k] = val;
    else if (typeof val === "string" && /^-?\d+$/.test(val)) out[k] = Number(val);
    else throw new NotificationMappingError(`${field}.${k} must be numeric`);
  }
  return Object.freeze(out);
}

export function mapNotificationStatisticsSnapshot(input: unknown): NotificationStatisticsSnapshot {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new NotificationMappingError("statistics payload must be JSON object");
  }
  const r = input as Record<string, unknown>;
  const totalRaw = r["total"];
  const total =
    typeof totalRaw === "number"
      ? totalRaw
      : typeof totalRaw === "string" && /^-?\d+$/.test(totalRaw)
        ? Number(totalRaw)
        : NaN;
  if (!Number.isFinite(total))
    throw new NotificationMappingError("statistics.total must be number");
  return Object.freeze<NotificationStatisticsSnapshot>({
    total,
    byStatus: toNumberMap(r["byStatus"], "statistics.byStatus"),
    byCategory: toNumberMap(r["byCategory"], "statistics.byCategory"),
    bySeverity: toNumberMap(r["bySeverity"], "statistics.bySeverity"),
  });
}

// ==================== Delivery summary ====================

export interface NotificationDeliveryChannelSummary {
  readonly status: NotificationDeliveryStatus;
  readonly attemptCount: number;
}

export interface NotificationDeliverySummary {
  readonly notificationId: EntityId;
  readonly byChannel: Readonly<Record<string, NotificationDeliveryChannelSummary>>;
}

export function mapNotificationDeliverySummary(input: unknown): NotificationDeliverySummary | null {
  if (input === null || input === undefined) return null;
  if (typeof input !== "object" || Array.isArray(input)) {
    throw new NotificationMappingError("delivery summary must be JSON object");
  }
  const r = input as Record<string, unknown>;
  const id = r["notificationId"];
  if (typeof id !== "string")
    throw new NotificationMappingError("delivery.notificationId required");
  const byChannelRaw = r["byChannel"];
  const byChannel: Record<string, NotificationDeliveryChannelSummary> = {};
  if (byChannelRaw && typeof byChannelRaw === "object" && !Array.isArray(byChannelRaw)) {
    for (const [ch, val] of Object.entries(byChannelRaw as Record<string, unknown>)) {
      if (!val || typeof val !== "object" || Array.isArray(val)) {
        throw new NotificationMappingError(`delivery.byChannel.${ch} must be object`);
      }
      const cell = val as Record<string, unknown>;
      const status = cell["status"];
      if (!isNotificationDeliveryStatus(status)) {
        throw new NotificationMappingError(`delivery.byChannel.${ch}.status invalid`);
      }
      const rawCount = cell["attemptCount"];
      const attemptCount =
        typeof rawCount === "number"
          ? rawCount
          : typeof rawCount === "string" && /^-?\d+$/.test(rawCount)
            ? Number(rawCount)
            : NaN;
      if (!Number.isFinite(attemptCount)) {
        throw new NotificationMappingError(`delivery.byChannel.${ch}.attemptCount invalid`);
      }
      byChannel[ch] = Object.freeze({ status, attemptCount });
    }
  }
  return Object.freeze<NotificationDeliverySummary>({
    notificationId: id as EntityId,
    byChannel: Object.freeze(byChannel),
  });
}

// ==================== Unread count ====================

export interface NotificationUnreadCount {
  readonly count: number;
}

export function mapNotificationUnreadCount(input: unknown): NotificationUnreadCount {
  const n =
    typeof input === "number"
      ? input
      : typeof input === "string" && /^-?\d+$/.test(input)
        ? Number(input)
        : NaN;
  if (!Number.isFinite(n) || n < 0) {
    throw new NotificationMappingError("unread count must be non-negative number");
  }
  return Object.freeze({ count: n });
}

// ==================== Suppress lints ====================

export type _Unused = typeof optBool | typeof optNumber;
