import { describe, expect, it } from "vitest";
import {
  NOTIFICATION_LIST_DEFAULTS,
  normalizeNotificationListQuery,
  validateCreateNotificationCommand,
  validateUpsertPreferenceCommand,
} from "./dto";
import { NotificationValidationError } from "@/domain/entities/notification";

const validCmd = {
  typeKey: "training.class.created.v1",
  tenantId: null,
  subjectKey: "n.subject",
  bodyKey: "n.body",
  variables: { className: "K1" },
  recipients: [{ recipientType: "USER" as const, userId: "11111111-1111-1111-1111-111111111111" }],
};

describe("validateCreateNotificationCommand", () => {
  it("accepts a well-formed command and freezes it", () => {
    const out = validateCreateNotificationCommand(validCmd);
    expect(out.localeDefault).toBe("vi-VN");
    expect(Object.isFrozen(out)).toBe(true);
    expect(Object.isFrozen(out.recipients)).toBe(true);
  });

  it("rejects malformed typeKey", () => {
    expect(() => validateCreateNotificationCommand({ ...validCmd, typeKey: "BAD KEY" })).toThrow(
      NotificationValidationError,
    );
  });

  it("rejects empty recipients", () => {
    expect(() => validateCreateNotificationCommand({ ...validCmd, recipients: [] })).toThrow(
      NotificationValidationError,
    );
  });

  it("rejects unsafe action URLs", () => {
    expect(() =>
      validateCreateNotificationCommand({ ...validCmd, actionUrl: "javascript:alert(1)" }),
    ).toThrow(NotificationValidationError);
  });

  it("rejects invalid recipient uuid", () => {
    expect(() =>
      validateCreateNotificationCommand({
        ...validCmd,
        recipients: [{ recipientType: "USER", userId: "not-a-uuid" }],
      }),
    ).toThrow(NotificationValidationError);
  });

  it("rejects expiresAt <= notBefore", () => {
    expect(() =>
      validateCreateNotificationCommand({
        ...validCmd,
        notBefore: "2026-07-18T00:00:00Z",
        expiresAt: "2026-07-17T00:00:00Z",
      }),
    ).toThrow(NotificationValidationError);
  });
});

describe("validateUpsertPreferenceCommand", () => {
  const base = {
    tenantId: null,
    typeKey: null,
    category: null,
    channelInApp: true,
    channelEmail: false,
    channelSms: false,
    channelPush: false,
    digestMode: "IMMEDIATE" as const,
    quietHoursEnabled: false,
    quietHoursStart: null,
    quietHoursEnd: null,
    quietHoursTimezone: null,
  };

  it("accepts baseline preference", () => {
    expect(validateUpsertPreferenceCommand(base).digestMode).toBe("IMMEDIATE");
  });

  it("rejects both typeKey and category set", () => {
    expect(() =>
      validateUpsertPreferenceCommand({
        ...base,
        typeKey: "training.class.created.v1",
        category: "TRAINING",
      }),
    ).toThrow(NotificationValidationError);
  });

  it("requires quiet hours when enabled", () => {
    expect(() =>
      validateUpsertPreferenceCommand({
        ...base,
        quietHoursEnabled: true,
        quietHoursStart: null,
        quietHoursEnd: null,
      }),
    ).toThrow(NotificationValidationError);
  });
});

describe("normalizeNotificationListQuery", () => {
  it("applies defaults and clamps values", () => {
    const q = normalizeNotificationListQuery();
    expect(q.limit).toBe(NOTIFICATION_LIST_DEFAULTS.limit);
    expect(q.offset).toBe(0);
    expect(q.unreadOnly).toBe(false);
  });

  it("enforces max limit", () => {
    expect(() => normalizeNotificationListQuery({ limit: 10_000 })).toThrow(
      NotificationValidationError,
    );
  });

  it("rejects until < since", () => {
    expect(() =>
      normalizeNotificationListQuery({
        since: "2026-07-18T10:00:00Z",
        until: "2026-07-18T09:00:00Z",
      }),
    ).toThrow(NotificationValidationError);
  });
});
