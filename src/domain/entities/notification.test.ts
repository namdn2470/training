import { describe, expect, it } from "vitest";
import {
  isNotificationCategory,
  isNotificationChannel,
  isNotificationDeliveryStatus,
  isNotificationSeverity,
  isNotificationStatus,
  mapNotificationRow,
  mapNotificationPreferenceRow,
  mapNotificationTypeRow,
  NotificationMappingError,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_CATEGORIES,
} from "./notification";

describe("notification domain — enums & guards", () => {
  it("channel guard accepts DB values and rejects unknowns", () => {
    for (const c of NOTIFICATION_CHANNELS) expect(isNotificationChannel(c)).toBe(true);
    expect(isNotificationChannel("FAX")).toBe(false);
    expect(isNotificationChannel(1)).toBe(false);
    expect(isNotificationChannel(null)).toBe(false);
  });

  it("category, severity, status guards match arrays", () => {
    for (const c of NOTIFICATION_CATEGORIES) expect(isNotificationCategory(c)).toBe(true);
    expect(isNotificationSeverity("INFO")).toBe(true);
    expect(isNotificationSeverity("EMERGENCY")).toBe(false);
    expect(isNotificationStatus("ACTIVE")).toBe(true);
    expect(isNotificationDeliveryStatus("PENDING")).toBe(true);
  });
});

describe("notification domain — mappers", () => {
  const validNotificationRow = {
    id: "11111111-1111-1111-1111-111111111111",
    tenant_id: null,
    type_key: "training.class.created.v1",
    category: "TRAINING",
    severity: "INFO",
    priority: "NORMAL",
    classification: "INTERNAL",
    status: "ACTIVE",
    source_type: "APP_COMMAND",
    source_id: null,
    subject_key: "n.subject",
    body_key: "n.body",
    action_url: null,
    locale_default: "vi-VN",
    variables: { className: "K1" },
    payload_hash: "abc",
    notification_hash: "def",
    not_before: null,
    expires_at: null,
    created_at: "2026-07-18T00:00:00Z",
    created_by: null,
  };

  it("maps a valid notification row into a frozen entity", () => {
    const n = mapNotificationRow(validNotificationRow);
    expect(n.typeKey).toBe("training.class.created.v1");
    expect(n.status).toBe("ACTIVE");
    expect(Object.isFrozen(n)).toBe(true);
    expect(Object.isFrozen(n.variables)).toBe(true);
  });

  it("rejects missing columns", () => {
    const { id: _drop, ...bad } = validNotificationRow;
    expect(() => mapNotificationRow(bad as unknown as typeof validNotificationRow)).toThrow(
      NotificationMappingError,
    );
  });

  it("rejects invalid enum values", () => {
    expect(() => mapNotificationRow({ ...validNotificationRow, severity: "EMERGENCY" })).toThrow(
      NotificationMappingError,
    );
  });

  it("maps preference row with nullable scope columns", () => {
    const p = mapNotificationPreferenceRow({
      id: "11111111-1111-1111-1111-111111111111",
      user_id: "22222222-2222-2222-2222-222222222222",
      tenant_id: null,
      type_key: null,
      category: null,
      channel_in_app: true,
      channel_email: false,
      channel_sms: false,
      channel_push: false,
      digest_mode: "IMMEDIATE",
      quiet_hours_enabled: false,
      quiet_hours_start: null,
      quiet_hours_end: null,
      quiet_hours_timezone: null,
      updated_at: "2026-07-18T00:00:00Z",
    });
    expect(p.digestMode).toBe("IMMEDIATE");
    expect(p.category).toBeNull();
  });

  it("maps a notification type registry row", () => {
    const t = mapNotificationTypeRow({
      type_key: "system.alert.v1",
      display_name_key: "n.sys",
      description_key: null,
      category: "SYSTEM",
      default_severity: "WARNING",
      default_priority: "HIGH",
      classification: "INTERNAL",
      default_channels: ["IN_APP"],
      mandatory_channels: [],
      user_opt_out_allowed: false,
      quiet_hours_honored: false,
      digest_eligible: false,
      retention_days: 90,
      rate_limit_per_hour: null,
      deduplication_window_seconds: null,
      is_active: true,
      version: 1,
    });
    expect(t.defaultChannels).toEqual(["IN_APP"]);
    expect(t.userOptOutAllowed).toBe(false);
  });
});
