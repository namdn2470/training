// ============================================================================
// BE-1.7 Turn B1 — Notification domain types, enums, guards, errors, mappers.
// Client-safe (no Supabase imports). Strict TypeScript, no `any`, no unchecked
// casts across the DB↔domain boundary.
// ============================================================================

import type { EntityId } from "../common/ids";

// ==================== ENUMS (mirror DB) ====================

export type NotificationChannel = "IN_APP" | "EMAIL" | "SMS" | "PUSH" | "WEBHOOK" | "VOICE";

export type NotificationCategory =
  | "SECURITY"
  | "SYSTEM"
  | "ACCOUNT"
  | "TRAINING"
  | "REFERRAL"
  | "CERTIFICATE"
  | "DOCUMENT"
  | "WORKFLOW"
  | "INTEGRATION"
  | "REPORTING"
  | "MAINTENANCE"
  | "ANNOUNCEMENT";

export type NotificationSeverity = "INFO" | "SUCCESS" | "WARNING" | "HIGH" | "CRITICAL";

export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type NotificationStatus =
  "ACTIVE" | "PARTIALLY_DELIVERED" | "DELIVERED" | "SUPPRESSED" | "CANCELLED" | "EXPIRED";

export type NotificationDeliveryStatus =
  | "PENDING"
  | "SCHEDULED"
  | "CLAIMED"
  | "SENDING"
  | "SENT"
  | "DELIVERED"
  | "RETRY"
  | "FAILED"
  | "SUPPRESSED"
  | "CANCELLED"
  | "EXPIRED";

export type NotificationAttemptStatus =
  | "STARTED"
  | "ACCEPTED"
  | "DELIVERED"
  | "FAILED_RETRYABLE"
  | "FAILED_PERMANENT"
  | "SUPPRESSED"
  | "CANCELLED"
  | "TIMED_OUT"
  | "ABANDONED";

export type NotificationRecipientType =
  "USER" | "ROLE" | "GROUP" | "TENANT_ADMINS" | "FACILITY_ADMINS" | "DEPARTMENT_ADMINS";

export type NotificationDigestMode = "IMMEDIATE" | "HOURLY" | "DAILY" | "WEEKLY" | "OFF";

export type NotificationSuppressionType =
  | "USER_PREFERENCE"
  | "TENANT_POLICY"
  | "MANDATORY_CHANNEL_NOT_CONFIGURED"
  | "QUIET_HOURS_DEFERRED"
  | "DUPLICATE"
  | "RATE_LIMIT"
  | "RECIPIENT_INACTIVE"
  | "RECIPIENT_UNRESOLVED"
  | "CHANNEL_UNAVAILABLE"
  | "CLASSIFICATION_RESTRICTED"
  | "EXPIRED"
  | "OPERATOR_CANCELLED"
  | "SECURITY_POLICY";

export type NotificationClassification = "PUBLIC" | "INTERNAL" | "SENSITIVE" | "RESTRICTED";

export type NotificationSourceType =
  | "APP_COMMAND"
  | "INTEGRATION_EVENT"
  | "BACKGROUND_JOB"
  | "SCHEDULE"
  | "OPERATOR"
  | "SECURITY_EVENT"
  | "SYSTEM";

// ==================== ENUM ARRAYS ====================

export const NOTIFICATION_CHANNELS: readonly NotificationChannel[] = Object.freeze([
  "IN_APP",
  "EMAIL",
  "SMS",
  "PUSH",
  "WEBHOOK",
  "VOICE",
]);

export const NOTIFICATION_CATEGORIES: readonly NotificationCategory[] = Object.freeze([
  "SECURITY",
  "SYSTEM",
  "ACCOUNT",
  "TRAINING",
  "REFERRAL",
  "CERTIFICATE",
  "DOCUMENT",
  "WORKFLOW",
  "INTEGRATION",
  "REPORTING",
  "MAINTENANCE",
  "ANNOUNCEMENT",
]);

export const NOTIFICATION_SEVERITIES: readonly NotificationSeverity[] = Object.freeze([
  "INFO",
  "SUCCESS",
  "WARNING",
  "HIGH",
  "CRITICAL",
]);

export const NOTIFICATION_PRIORITIES: readonly NotificationPriority[] = Object.freeze([
  "LOW",
  "NORMAL",
  "HIGH",
  "URGENT",
]);

export const NOTIFICATION_STATUSES: readonly NotificationStatus[] = Object.freeze([
  "ACTIVE",
  "PARTIALLY_DELIVERED",
  "DELIVERED",
  "SUPPRESSED",
  "CANCELLED",
  "EXPIRED",
]);

export const NOTIFICATION_DELIVERY_STATUSES: readonly NotificationDeliveryStatus[] = Object.freeze([
  "PENDING",
  "SCHEDULED",
  "CLAIMED",
  "SENDING",
  "SENT",
  "DELIVERED",
  "RETRY",
  "FAILED",
  "SUPPRESSED",
  "CANCELLED",
  "EXPIRED",
]);

export const NOTIFICATION_ATTEMPT_STATUSES: readonly NotificationAttemptStatus[] = Object.freeze([
  "STARTED",
  "ACCEPTED",
  "DELIVERED",
  "FAILED_RETRYABLE",
  "FAILED_PERMANENT",
  "SUPPRESSED",
  "CANCELLED",
  "TIMED_OUT",
  "ABANDONED",
]);

export const NOTIFICATION_RECIPIENT_TYPES: readonly NotificationRecipientType[] = Object.freeze([
  "USER",
  "ROLE",
  "GROUP",
  "TENANT_ADMINS",
  "FACILITY_ADMINS",
  "DEPARTMENT_ADMINS",
]);

export const NOTIFICATION_DIGEST_MODES: readonly NotificationDigestMode[] = Object.freeze([
  "IMMEDIATE",
  "HOURLY",
  "DAILY",
  "WEEKLY",
  "OFF",
]);

export const NOTIFICATION_SUPPRESSION_TYPES: readonly NotificationSuppressionType[] = Object.freeze(
  [
    "USER_PREFERENCE",
    "TENANT_POLICY",
    "MANDATORY_CHANNEL_NOT_CONFIGURED",
    "QUIET_HOURS_DEFERRED",
    "DUPLICATE",
    "RATE_LIMIT",
    "RECIPIENT_INACTIVE",
    "RECIPIENT_UNRESOLVED",
    "CHANNEL_UNAVAILABLE",
    "CLASSIFICATION_RESTRICTED",
    "EXPIRED",
    "OPERATOR_CANCELLED",
    "SECURITY_POLICY",
  ],
);

export const NOTIFICATION_CLASSIFICATIONS: readonly NotificationClassification[] = Object.freeze([
  "PUBLIC",
  "INTERNAL",
  "SENSITIVE",
  "RESTRICTED",
]);

export const NOTIFICATION_SOURCE_TYPES: readonly NotificationSourceType[] = Object.freeze([
  "APP_COMMAND",
  "INTEGRATION_EVENT",
  "BACKGROUND_JOB",
  "SCHEDULE",
  "OPERATOR",
  "SECURITY_EVENT",
  "SYSTEM",
]);

// ==================== TYPE GUARDS ====================

function inList<T extends string>(list: readonly T[]): (v: unknown) => v is T {
  const set = new Set<string>(list);
  return (v: unknown): v is T => typeof v === "string" && set.has(v);
}

export const isNotificationChannel = inList(NOTIFICATION_CHANNELS);
export const isNotificationCategory = inList(NOTIFICATION_CATEGORIES);
export const isNotificationSeverity = inList(NOTIFICATION_SEVERITIES);
export const isNotificationPriority = inList(NOTIFICATION_PRIORITIES);
export const isNotificationStatus = inList(NOTIFICATION_STATUSES);
export const isNotificationDeliveryStatus = inList(NOTIFICATION_DELIVERY_STATUSES);
export const isNotificationAttemptStatus = inList(NOTIFICATION_ATTEMPT_STATUSES);
export const isNotificationRecipientType = inList(NOTIFICATION_RECIPIENT_TYPES);
export const isNotificationDigestMode = inList(NOTIFICATION_DIGEST_MODES);
export const isNotificationSuppressionType = inList(NOTIFICATION_SUPPRESSION_TYPES);
export const isNotificationClassification = inList(NOTIFICATION_CLASSIFICATIONS);
export const isNotificationSourceType = inList(NOTIFICATION_SOURCE_TYPES);

// ==================== ENTITIES ====================

/** Registry entry describing a semantic notification type. */
export interface NotificationType {
  readonly typeKey: string;
  readonly displayNameKey: string;
  readonly descriptionKey: string | null;
  readonly category: NotificationCategory;
  readonly defaultSeverity: NotificationSeverity;
  readonly defaultPriority: NotificationPriority;
  readonly classification: NotificationClassification;
  readonly defaultChannels: readonly NotificationChannel[];
  readonly mandatoryChannels: readonly NotificationChannel[];
  readonly userOptOutAllowed: boolean;
  readonly quietHoursHonored: boolean;
  readonly digestEligible: boolean;
  readonly retentionDays: number;
  readonly rateLimitPerHour: number | null;
  readonly deduplicationWindowSeconds: number | null;
  readonly isActive: boolean;
  readonly version: number;
}

/** Semantic notification envelope, immutable after creation. */
export interface Notification {
  readonly id: EntityId;
  readonly tenantId: EntityId | null;
  readonly typeKey: string;
  readonly category: NotificationCategory;
  readonly severity: NotificationSeverity;
  readonly priority: NotificationPriority;
  readonly classification: NotificationClassification;
  readonly status: NotificationStatus;
  readonly sourceType: NotificationSourceType;
  readonly sourceId: EntityId | null;
  readonly subjectKey: string;
  readonly bodyKey: string;
  readonly actionUrl: string | null;
  readonly localeDefault: string;
  readonly variables: Readonly<Record<string, unknown>>;
  readonly payloadHash: string;
  readonly notificationHash: string;
  readonly notBefore: string | null;
  readonly expiresAt: string | null;
  readonly createdAt: string;
  readonly createdBy: EntityId | null;
}

export interface NotificationRecipient {
  readonly id: EntityId;
  readonly notificationId: EntityId;
  readonly recipientType: NotificationRecipientType;
  readonly userId: EntityId | null;
  readonly roleCode: string | null;
  readonly groupKey: string | null;
  readonly locale: string;
  readonly readAt: string | null;
  readonly archivedAt: string | null;
  readonly dismissedAt: string | null;
  readonly firstDeliveredAt: string | null;
  readonly firstSeenAt: string | null;
  readonly createdAt: string;
}

export interface NotificationDelivery {
  readonly id: EntityId;
  readonly notificationId: EntityId;
  readonly recipientId: EntityId;
  readonly channel: NotificationChannel;
  readonly status: NotificationDeliveryStatus;
  readonly providerCode: string | null;
  readonly attemptCount: number;
  readonly lastAttemptAt: string | null;
  readonly deliveredAt: string | null;
  readonly failureReason: string | null;
  readonly failureCategory: string | null;
  readonly nextRetryAt: string | null;
  readonly suppressionType: NotificationSuppressionType | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NotificationDeliveryAttempt {
  readonly id: EntityId;
  readonly deliveryId: EntityId;
  readonly attemptNumber: number;
  readonly status: NotificationAttemptStatus;
  readonly startedAt: string;
  readonly completedAt: string | null;
  readonly providerMessageId: string | null;
  readonly providerErrorCode: string | null;
  readonly providerErrorMessage: string | null;
  readonly durationMs: number | null;
}

export interface NotificationPreference {
  readonly id: EntityId;
  readonly userId: EntityId;
  readonly tenantId: EntityId | null;
  readonly typeKey: string | null;
  readonly category: NotificationCategory | null;
  readonly channelInApp: boolean;
  readonly channelEmail: boolean;
  readonly channelSms: boolean;
  readonly channelPush: boolean;
  readonly digestMode: NotificationDigestMode;
  readonly quietHoursEnabled: boolean;
  readonly quietHoursStart: string | null; // HH:MM:SS
  readonly quietHoursEnd: string | null;
  readonly quietHoursTimezone: string | null; // IANA
  readonly updatedAt: string;
}

export interface NotificationTenantPolicy {
  readonly tenantId: EntityId;
  readonly emailEnabled: boolean;
  readonly smsEnabled: boolean;
  readonly pushEnabled: boolean;
  readonly webhookEnabled: boolean;
  readonly voiceEnabled: boolean;
  readonly defaultQuietHoursStart: string | null;
  readonly defaultQuietHoursEnd: string | null;
  readonly defaultTimezone: string | null;
  readonly maxDailyPerUser: number | null;
  readonly retentionOverrideDays: number | null;
  readonly policyVersion: number;
  readonly updatedAt: string;
}

export interface NotificationSuppression {
  readonly id: EntityId;
  readonly notificationId: EntityId | null;
  readonly recipientId: EntityId | null;
  readonly userId: EntityId | null;
  readonly tenantId: EntityId | null;
  readonly channel: NotificationChannel | null;
  readonly suppressionType: NotificationSuppressionType;
  readonly reason: string;
  readonly createdAt: string;
}

export interface NotificationTemplate {
  readonly id: EntityId;
  readonly typeKey: string;
  readonly channel: NotificationChannel;
  readonly locale: string;
  readonly currentVersion: number;
  readonly updatedAt: string;
}

export interface NotificationTemplateVersion {
  readonly id: EntityId;
  readonly templateId: EntityId;
  readonly version: number;
  readonly subject: string;
  readonly body: string;
  readonly variables: readonly string[];
  readonly publishedAt: string | null;
  readonly retiredAt: string | null;
  readonly createdAt: string;
}

export interface NotificationEventBinding {
  readonly id: EntityId;
  readonly eventTypeKey: string;
  readonly notificationTypeKey: string;
  readonly isActive: boolean;
  readonly createdAt: string;
}

// ==================== ERRORS ====================

export class NotificationDomainError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "NotificationDomainError";
    this.code = code;
  }
}

export class NotificationMappingError extends NotificationDomainError {
  constructor(message: string) {
    super("NOTIFICATION_MAPPING_ERROR", message);
    this.name = "NotificationMappingError";
  }
}

export class NotificationValidationError extends NotificationDomainError {
  readonly field: string;
  constructor(field: string, message: string) {
    super("NOTIFICATION_VALIDATION_ERROR", message);
    this.name = "NotificationValidationError";
    this.field = field;
  }
}

// ==================== MAPPER HELPERS ====================

type Row = Readonly<Record<string, unknown>>;

function req(row: Row, key: string): unknown {
  if (!(key in row)) {
    throw new NotificationMappingError(`missing column "${key}"`);
  }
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
function reqEnum<T extends string>(row: Row, key: string, guard: (x: unknown) => x is T): T {
  const v = req(row, key);
  if (!guard(v))
    throw new NotificationMappingError(`column "${key}" has invalid enum value: ${String(v)}`);
  return v;
}
function optEnum<T extends string>(row: Row, key: string, guard: (x: unknown) => x is T): T | null {
  const v = row[key];
  if (v === null || v === undefined) return null;
  if (!guard(v))
    throw new NotificationMappingError(`column "${key}" has invalid enum value: ${String(v)}`);
  return v;
}
function reqJsonObject(row: Row, key: string): Readonly<Record<string, unknown>> {
  const v = req(row, key);
  if (v === null || typeof v !== "object" || Array.isArray(v)) {
    throw new NotificationMappingError(`column "${key}" must be a JSON object`);
  }
  return Object.freeze({ ...(v as Record<string, unknown>) });
}
function reqStringArray(row: Row, key: string): readonly string[] {
  const v = req(row, key);
  if (!Array.isArray(v)) throw new NotificationMappingError(`column "${key}" must be array`);
  for (const item of v) {
    if (typeof item !== "string") {
      throw new NotificationMappingError(`column "${key}" contains non-string entry`);
    }
  }
  return Object.freeze([...(v as string[])]);
}
function reqChannelArray(row: Row, key: string): readonly NotificationChannel[] {
  const arr = reqStringArray(row, key);
  for (const c of arr) {
    if (!isNotificationChannel(c)) {
      throw new NotificationMappingError(`column "${key}" contains invalid channel: ${c}`);
    }
  }
  return arr as readonly NotificationChannel[];
}

// ==================== MAPPERS ====================

export function mapNotificationTypeRow(row: Row): NotificationType {
  return Object.freeze<NotificationType>({
    typeKey: reqString(row, "type_key"),
    displayNameKey: reqString(row, "display_name_key"),
    descriptionKey: optString(row, "description_key"),
    category: reqEnum(row, "category", isNotificationCategory),
    defaultSeverity: reqEnum(row, "default_severity", isNotificationSeverity),
    defaultPriority: reqEnum(row, "default_priority", isNotificationPriority),
    classification: reqEnum(row, "classification", isNotificationClassification),
    defaultChannels: reqChannelArray(row, "default_channels"),
    mandatoryChannels: reqChannelArray(row, "mandatory_channels"),
    userOptOutAllowed: reqBool(row, "user_opt_out_allowed"),
    quietHoursHonored: reqBool(row, "quiet_hours_honored"),
    digestEligible: reqBool(row, "digest_eligible"),
    retentionDays: reqNumber(row, "retention_days"),
    rateLimitPerHour: optNumber(row, "rate_limit_per_hour"),
    deduplicationWindowSeconds: optNumber(row, "deduplication_window_seconds"),
    isActive: reqBool(row, "is_active"),
    version: reqNumber(row, "version"),
  });
}

export function mapNotificationRow(row: Row): Notification {
  return Object.freeze<Notification>({
    id: reqString(row, "id") as EntityId,
    tenantId: optString(row, "tenant_id") as EntityId | null,
    typeKey: reqString(row, "type_key"),
    category: reqEnum(row, "category", isNotificationCategory),
    severity: reqEnum(row, "severity", isNotificationSeverity),
    priority: reqEnum(row, "priority", isNotificationPriority),
    classification: reqEnum(row, "classification", isNotificationClassification),
    status: reqEnum(row, "status", isNotificationStatus),
    sourceType: reqEnum(row, "source_type", isNotificationSourceType),
    sourceId: optString(row, "source_id") as EntityId | null,
    subjectKey: reqString(row, "subject_key"),
    bodyKey: reqString(row, "body_key"),
    actionUrl: optString(row, "action_url"),
    localeDefault: reqString(row, "locale_default"),
    variables: reqJsonObject(row, "variables"),
    payloadHash: reqString(row, "payload_hash"),
    notificationHash: reqString(row, "notification_hash"),
    notBefore: optString(row, "not_before"),
    expiresAt: optString(row, "expires_at"),
    createdAt: reqString(row, "created_at"),
    createdBy: optString(row, "created_by") as EntityId | null,
  });
}

export function mapNotificationRecipientRow(row: Row): NotificationRecipient {
  return Object.freeze<NotificationRecipient>({
    id: reqString(row, "id") as EntityId,
    notificationId: reqString(row, "notification_id") as EntityId,
    recipientType: reqEnum(row, "recipient_type", isNotificationRecipientType),
    userId: optString(row, "user_id") as EntityId | null,
    roleCode: optString(row, "role_code"),
    groupKey: optString(row, "group_key"),
    locale: reqString(row, "locale"),
    readAt: optString(row, "read_at"),
    archivedAt: optString(row, "archived_at"),
    dismissedAt: optString(row, "dismissed_at"),
    firstDeliveredAt: optString(row, "first_delivered_at"),
    firstSeenAt: optString(row, "first_seen_at"),
    createdAt: reqString(row, "created_at"),
  });
}

export function mapNotificationDeliveryRow(row: Row): NotificationDelivery {
  return Object.freeze<NotificationDelivery>({
    id: reqString(row, "id") as EntityId,
    notificationId: reqString(row, "notification_id") as EntityId,
    recipientId: reqString(row, "recipient_id") as EntityId,
    channel: reqEnum(row, "channel", isNotificationChannel),
    status: reqEnum(row, "status", isNotificationDeliveryStatus),
    providerCode: optString(row, "provider_code"),
    attemptCount: reqNumber(row, "attempt_count"),
    lastAttemptAt: optString(row, "last_attempt_at"),
    deliveredAt: optString(row, "delivered_at"),
    failureReason: optString(row, "failure_reason"),
    failureCategory: optString(row, "failure_category"),
    nextRetryAt: optString(row, "next_retry_at"),
    suppressionType: optEnum(row, "suppression_type", isNotificationSuppressionType),
    createdAt: reqString(row, "created_at"),
    updatedAt: reqString(row, "updated_at"),
  });
}

export function mapNotificationDeliveryAttemptRow(row: Row): NotificationDeliveryAttempt {
  return Object.freeze<NotificationDeliveryAttempt>({
    id: reqString(row, "id") as EntityId,
    deliveryId: reqString(row, "delivery_id") as EntityId,
    attemptNumber: reqNumber(row, "attempt_number"),
    status: reqEnum(row, "status", isNotificationAttemptStatus),
    startedAt: reqString(row, "started_at"),
    completedAt: optString(row, "completed_at"),
    providerMessageId: optString(row, "provider_message_id"),
    providerErrorCode: optString(row, "provider_error_code"),
    providerErrorMessage: optString(row, "provider_error_message"),
    durationMs: optNumber(row, "duration_ms"),
  });
}

export function mapNotificationPreferenceRow(row: Row): NotificationPreference {
  return Object.freeze<NotificationPreference>({
    id: reqString(row, "id") as EntityId,
    userId: reqString(row, "user_id") as EntityId,
    tenantId: optString(row, "tenant_id") as EntityId | null,
    typeKey: optString(row, "type_key"),
    category: optEnum(row, "category", isNotificationCategory),
    channelInApp: reqBool(row, "channel_in_app"),
    channelEmail: reqBool(row, "channel_email"),
    channelSms: reqBool(row, "channel_sms"),
    channelPush: reqBool(row, "channel_push"),
    digestMode: reqEnum(row, "digest_mode", isNotificationDigestMode),
    quietHoursEnabled: reqBool(row, "quiet_hours_enabled"),
    quietHoursStart: optString(row, "quiet_hours_start"),
    quietHoursEnd: optString(row, "quiet_hours_end"),
    quietHoursTimezone: optString(row, "quiet_hours_timezone"),
    updatedAt: reqString(row, "updated_at"),
  });
}

export function mapNotificationTenantPolicyRow(row: Row): NotificationTenantPolicy {
  return Object.freeze<NotificationTenantPolicy>({
    tenantId: reqString(row, "tenant_id") as EntityId,
    emailEnabled: reqBool(row, "email_enabled"),
    smsEnabled: reqBool(row, "sms_enabled"),
    pushEnabled: reqBool(row, "push_enabled"),
    webhookEnabled: reqBool(row, "webhook_enabled"),
    voiceEnabled: reqBool(row, "voice_enabled"),
    defaultQuietHoursStart: optString(row, "default_quiet_hours_start"),
    defaultQuietHoursEnd: optString(row, "default_quiet_hours_end"),
    defaultTimezone: optString(row, "default_timezone"),
    maxDailyPerUser: optNumber(row, "max_daily_per_user"),
    retentionOverrideDays: optNumber(row, "retention_override_days"),
    policyVersion: reqNumber(row, "policy_version"),
    updatedAt: reqString(row, "updated_at"),
  });
}

export function mapNotificationSuppressionRow(row: Row): NotificationSuppression {
  return Object.freeze<NotificationSuppression>({
    id: reqString(row, "id") as EntityId,
    notificationId: optString(row, "notification_id") as EntityId | null,
    recipientId: optString(row, "recipient_id") as EntityId | null,
    userId: optString(row, "user_id") as EntityId | null,
    tenantId: optString(row, "tenant_id") as EntityId | null,
    channel: optEnum(row, "channel", isNotificationChannel),
    suppressionType: reqEnum(row, "suppression_type", isNotificationSuppressionType),
    reason: reqString(row, "reason"),
    createdAt: reqString(row, "created_at"),
  });
}

export function mapNotificationTemplateRow(row: Row): NotificationTemplate {
  return Object.freeze<NotificationTemplate>({
    id: reqString(row, "id") as EntityId,
    typeKey: reqString(row, "type_key"),
    channel: reqEnum(row, "channel", isNotificationChannel),
    locale: reqString(row, "locale"),
    currentVersion: reqNumber(row, "current_version"),
    updatedAt: reqString(row, "updated_at"),
  });
}

export function mapNotificationTemplateVersionRow(row: Row): NotificationTemplateVersion {
  return Object.freeze<NotificationTemplateVersion>({
    id: reqString(row, "id") as EntityId,
    templateId: reqString(row, "template_id") as EntityId,
    version: reqNumber(row, "version"),
    subject: reqString(row, "subject"),
    body: reqString(row, "body"),
    variables: reqStringArray(row, "variables"),
    publishedAt: optString(row, "published_at"),
    retiredAt: optString(row, "retired_at"),
    createdAt: reqString(row, "created_at"),
  });
}

export function mapNotificationEventBindingRow(row: Row): NotificationEventBinding {
  return Object.freeze<NotificationEventBinding>({
    id: reqString(row, "id") as EntityId,
    eventTypeKey: reqString(row, "event_type_key"),
    notificationTypeKey: reqString(row, "notification_type_key"),
    isActive: reqBool(row, "is_active"),
    createdAt: reqString(row, "created_at"),
  });
}
