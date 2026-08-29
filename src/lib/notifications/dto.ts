// ============================================================================
// BE-1.7 Turn B1 — Notification DTOs, query normalization, command validation.
// Client-safe. All command inputs pass through here before adapters.
// ============================================================================

import type { EntityId } from "@/domain/common/ids";
import {
  isNotificationCategory,
  isNotificationChannel,
  isNotificationDigestMode,
  isNotificationPriority,
  isNotificationRecipientType,
  isNotificationSeverity,
  isNotificationStatus,
  NotificationValidationError,
  type NotificationCategory,
  type NotificationChannel,
  type NotificationDigestMode,
  type NotificationPriority,
  type NotificationRecipientType,
  type NotificationSeverity,
  type NotificationStatus,
} from "@/domain/entities/notification";
import {
  assertMaxLength,
  assertSafeNotificationActionUrl,
  isValidLocaleTag,
  isValidQuietHoursTime,
  NOTIFICATION_CONTENT_LIMITS,
  normalizeLocale,
  validateTemplateVariables,
} from "./helpers";

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const TYPE_KEY_RE = /^[a-z][a-z0-9]*(?:\.[a-z0-9]+)+(?:\.v\d+)?$/;

// ==================== Shared assertions ====================

function assertUuid(field: string, value: unknown): EntityId {
  if (typeof value !== "string" || !UUID_RE.test(value)) {
    throw new NotificationValidationError(field, `${field} must be a UUID`);
  }
  return value as EntityId;
}

function assertOptionalUuid(field: string, value: unknown): EntityId | null {
  if (value === null || value === undefined) return null;
  return assertUuid(field, value);
}

function assertNonEmpty(field: string, value: unknown, max: number): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new NotificationValidationError(field, `${field} is required`);
  }
  assertMaxLength(field, value, max);
  return value;
}

function assertTypeKey(field: string, value: unknown): string {
  const s = assertNonEmpty(field, value, NOTIFICATION_CONTENT_LIMITS.typeKeyMaxLength);
  if (!TYPE_KEY_RE.test(s)) {
    throw new NotificationValidationError(
      field,
      `${field} must be a dotted type key (e.g. training.class.created.v1)`,
    );
  }
  return s;
}

function assertBool(field: string, value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw new NotificationValidationError(field, `${field} must be boolean`);
  }
  return value;
}

// ==================== Commands ====================

export interface CreateNotificationRecipientInput {
  readonly recipientType: NotificationRecipientType;
  readonly userId?: EntityId | null;
  readonly roleCode?: string | null;
  readonly groupKey?: string | null;
  readonly locale?: string | null;
}

export interface CreateNotificationCommand {
  readonly typeKey: string;
  readonly tenantId: EntityId | null;
  readonly subjectKey: string;
  readonly bodyKey: string;
  readonly variables: Readonly<Record<string, unknown>>;
  readonly recipients: readonly CreateNotificationRecipientInput[];
  readonly overrideChannels?: readonly NotificationChannel[];
  readonly severity?: NotificationSeverity;
  readonly priority?: NotificationPriority;
  readonly actionUrl?: string | null;
  readonly localeDefault?: string;
  readonly notBefore?: string | null;
  readonly expiresAt?: string | null;
  readonly sourceId?: EntityId | null;
  readonly deduplicationKey?: string | null;
}

export interface ValidatedCreateNotificationCommand extends CreateNotificationCommand {
  readonly localeDefault: string;
}

/**
 * Validates a create-notification command against content limits and enum
 * constraints. Returns a normalized, defensively-copied command.
 */
export function validateCreateNotificationCommand(
  raw: CreateNotificationCommand,
): ValidatedCreateNotificationCommand {
  const typeKey = assertTypeKey("typeKey", raw.typeKey);
  const tenantId = assertOptionalUuid("tenantId", raw.tenantId);
  const subjectKey = assertNonEmpty(
    "subjectKey",
    raw.subjectKey,
    NOTIFICATION_CONTENT_LIMITS.subjectKeyMaxLength,
  );
  const bodyKey = assertNonEmpty(
    "bodyKey",
    raw.bodyKey,
    NOTIFICATION_CONTENT_LIMITS.bodyKeyMaxLength,
  );

  if (raw.variables === null || typeof raw.variables !== "object" || Array.isArray(raw.variables)) {
    throw new NotificationValidationError("variables", "variables must be an object");
  }
  const varKeys = Object.keys(raw.variables);
  if (varKeys.length > NOTIFICATION_CONTENT_LIMITS.variablesMaxCount) {
    throw new NotificationValidationError("variables", "too many variables");
  }
  for (const k of varKeys) {
    assertMaxLength(`variables.${k}`, k, NOTIFICATION_CONTENT_LIMITS.variableKeyMaxLength);
  }
  validateTemplateVariables(raw.variables, []);

  if (!Array.isArray(raw.recipients) || raw.recipients.length === 0) {
    throw new NotificationValidationError("recipients", "at least one recipient is required");
  }
  if (raw.recipients.length > NOTIFICATION_CONTENT_LIMITS.recipientsMaxPerCommand) {
    throw new NotificationValidationError("recipients", "too many recipients");
  }
  const recipients: CreateNotificationRecipientInput[] = raw.recipients.map((r, i) => {
    if (!isNotificationRecipientType(r.recipientType)) {
      throw new NotificationValidationError(
        `recipients[${i}].recipientType`,
        "invalid recipient type",
      );
    }
    return {
      recipientType: r.recipientType,
      userId: assertOptionalUuid(`recipients[${i}].userId`, r.userId ?? null),
      roleCode: r.roleCode ?? null,
      groupKey: r.groupKey ?? null,
      locale: r.locale ? normalizeLocale(r.locale) : null,
    };
  });

  let overrideChannels: readonly NotificationChannel[] | undefined;
  if (raw.overrideChannels !== undefined) {
    if (!Array.isArray(raw.overrideChannels)) {
      throw new NotificationValidationError("overrideChannels", "must be array");
    }
    if (raw.overrideChannels.length > NOTIFICATION_CONTENT_LIMITS.channelsMaxPerCommand) {
      throw new NotificationValidationError("overrideChannels", "too many channels");
    }
    for (const c of raw.overrideChannels) {
      if (!isNotificationChannel(c)) {
        throw new NotificationValidationError("overrideChannels", `invalid channel: ${String(c)}`);
      }
    }
    overrideChannels = Object.freeze([...raw.overrideChannels]);
  }

  if (raw.severity !== undefined && !isNotificationSeverity(raw.severity)) {
    throw new NotificationValidationError("severity", "invalid severity");
  }
  if (raw.priority !== undefined && !isNotificationPriority(raw.priority)) {
    throw new NotificationValidationError("priority", "invalid priority");
  }

  if (raw.actionUrl !== undefined && raw.actionUrl !== null) {
    assertMaxLength("actionUrl", raw.actionUrl, NOTIFICATION_CONTENT_LIMITS.actionUrlMaxLength);
    assertSafeNotificationActionUrl(raw.actionUrl);
  }

  const localeDefault = normalizeLocale(raw.localeDefault);

  if (raw.notBefore && raw.expiresAt) {
    if (Date.parse(raw.expiresAt) <= Date.parse(raw.notBefore)) {
      throw new NotificationValidationError("expiresAt", "expiresAt must be after notBefore");
    }
  }

  return Object.freeze<ValidatedCreateNotificationCommand>({
    typeKey,
    tenantId,
    subjectKey,
    bodyKey,
    variables: Object.freeze({ ...raw.variables }),
    recipients: Object.freeze(recipients),
    overrideChannels,
    severity: raw.severity,
    priority: raw.priority,
    actionUrl: raw.actionUrl ?? null,
    localeDefault,
    notBefore: raw.notBefore ?? null,
    expiresAt: raw.expiresAt ?? null,
    sourceId: assertOptionalUuid("sourceId", raw.sourceId ?? null),
    deduplicationKey: raw.deduplicationKey ?? null,
  });
}

// ==================== Preference commands ====================

export interface UpsertPreferenceCommand {
  readonly tenantId: EntityId | null;
  readonly typeKey: string | null;
  readonly category: NotificationCategory | null;
  readonly channelInApp: boolean;
  readonly channelEmail: boolean;
  readonly channelSms: boolean;
  readonly channelPush: boolean;
  readonly digestMode: NotificationDigestMode;
  readonly quietHoursEnabled: boolean;
  readonly quietHoursStart: string | null;
  readonly quietHoursEnd: string | null;
  readonly quietHoursTimezone: string | null;
}

export function validateUpsertPreferenceCommand(
  raw: UpsertPreferenceCommand,
): UpsertPreferenceCommand {
  assertOptionalUuid("tenantId", raw.tenantId);
  if (raw.typeKey !== null) assertTypeKey("typeKey", raw.typeKey);
  if (raw.category !== null && !isNotificationCategory(raw.category)) {
    throw new NotificationValidationError("category", "invalid category");
  }
  if (raw.typeKey !== null && raw.category !== null) {
    throw new NotificationValidationError("scope", "typeKey and category are mutually exclusive");
  }
  assertBool("channelInApp", raw.channelInApp);
  assertBool("channelEmail", raw.channelEmail);
  assertBool("channelSms", raw.channelSms);
  assertBool("channelPush", raw.channelPush);
  if (!isNotificationDigestMode(raw.digestMode)) {
    throw new NotificationValidationError("digestMode", "invalid digest mode");
  }
  assertBool("quietHoursEnabled", raw.quietHoursEnabled);
  if (raw.quietHoursEnabled) {
    if (!raw.quietHoursStart || !isValidQuietHoursTime(raw.quietHoursStart)) {
      throw new NotificationValidationError("quietHoursStart", "invalid quiet hours start");
    }
    if (!raw.quietHoursEnd || !isValidQuietHoursTime(raw.quietHoursEnd)) {
      throw new NotificationValidationError("quietHoursEnd", "invalid quiet hours end");
    }
  }
  if (raw.quietHoursTimezone !== null) {
    if (
      typeof raw.quietHoursTimezone !== "string" ||
      raw.quietHoursTimezone.length === 0 ||
      raw.quietHoursTimezone.length > 64
    ) {
      throw new NotificationValidationError("quietHoursTimezone", "invalid timezone");
    }
  }
  return Object.freeze({ ...raw });
}

// ==================== Query normalization ====================

export interface NotificationListQuery {
  readonly tenantId?: EntityId | null;
  readonly category?: NotificationCategory;
  readonly severity?: NotificationSeverity;
  readonly priority?: NotificationPriority;
  readonly unreadOnly?: boolean;
  readonly includeArchived?: boolean;
  readonly status?: NotificationStatus;
  readonly since?: string | null;
  readonly until?: string | null;
  readonly limit?: number;
  readonly offset?: number;
}

export interface NormalizedNotificationListQuery {
  readonly tenantId: EntityId | null;
  readonly category: NotificationCategory | null;
  readonly severity: NotificationSeverity | null;
  readonly priority: NotificationPriority | null;
  readonly unreadOnly: boolean;
  readonly includeArchived: boolean;
  readonly status: NotificationStatus | null;
  readonly since: string | null;
  readonly until: string | null;
  readonly limit: number;
  readonly offset: number;
}

export const NOTIFICATION_LIST_DEFAULTS = Object.freeze({
  limit: 50,
  maxLimit: 200,
  offset: 0,
} as const);

export function normalizeNotificationListQuery(
  raw: NotificationListQuery = {},
): NormalizedNotificationListQuery {
  const tenantId = raw.tenantId === undefined ? null : assertOptionalUuid("tenantId", raw.tenantId);
  if (raw.category !== undefined && !isNotificationCategory(raw.category)) {
    throw new NotificationValidationError("category", "invalid category");
  }
  if (raw.severity !== undefined && !isNotificationSeverity(raw.severity)) {
    throw new NotificationValidationError("severity", "invalid severity");
  }
  if (raw.priority !== undefined && !isNotificationPriority(raw.priority)) {
    throw new NotificationValidationError("priority", "invalid priority");
  }
  if (raw.status !== undefined && !isNotificationStatus(raw.status)) {
    throw new NotificationValidationError("status", "invalid status");
  }

  const limit = clampInt(
    "limit",
    raw.limit,
    1,
    NOTIFICATION_LIST_DEFAULTS.maxLimit,
    NOTIFICATION_LIST_DEFAULTS.limit,
  );
  const offset = clampInt("offset", raw.offset, 0, 1_000_000, NOTIFICATION_LIST_DEFAULTS.offset);

  if (raw.since && Number.isNaN(Date.parse(raw.since))) {
    throw new NotificationValidationError("since", "invalid ISO timestamp");
  }
  if (raw.until && Number.isNaN(Date.parse(raw.until))) {
    throw new NotificationValidationError("until", "invalid ISO timestamp");
  }
  if (raw.since && raw.until && Date.parse(raw.until) < Date.parse(raw.since)) {
    throw new NotificationValidationError("until", "until must be >= since");
  }

  return Object.freeze<NormalizedNotificationListQuery>({
    tenantId,
    category: raw.category ?? null,
    severity: raw.severity ?? null,
    priority: raw.priority ?? null,
    unreadOnly: !!raw.unreadOnly,
    includeArchived: !!raw.includeArchived,
    status: raw.status ?? null,
    since: raw.since ?? null,
    until: raw.until ?? null,
    limit,
    offset,
  });
}

function clampInt(
  field: string,
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "number" || !Number.isFinite(value) || !Number.isInteger(value)) {
    throw new NotificationValidationError(field, `${field} must be an integer`);
  }
  if (value < min || value > max) {
    throw new NotificationValidationError(field, `${field} must be within [${min}, ${max}]`);
  }
  return value;
}

// ==================== Locale helpers re-export ====================

export { isValidLocaleTag, normalizeLocale };
