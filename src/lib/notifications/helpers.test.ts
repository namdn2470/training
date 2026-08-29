import { describe, expect, it } from "vitest";
import {
  canonicalizeNotificationJson,
  extractTemplateVariables,
  isSafeNotificationActionUrl,
  isValidLocaleTag,
  isValidQuietHoursTime,
  isWithinQuietHours,
  normalizeLocale,
  redactNotificationJson,
  renderNotificationTemplate,
  validateTemplateVariables,
} from "./helpers";
import { NotificationValidationError } from "@/domain/entities/notification";

describe("redactNotificationJson", () => {
  it("redacts sensitive keys recursively", () => {
    const out = redactNotificationJson({
      password: "x",
      api_key: "y",
      ok: 1,
      nested: { AUTHORIZATION: "z", ok: 2 },
      arr: [{ token: "t" }, { ok: 3 }],
    }) as Record<string, unknown>;
    expect(out.password).toBe("[REDACTED]");
    expect(out.api_key).toBe("[REDACTED]");
    expect(out.ok).toBe(1);
    expect((out.nested as Record<string, unknown>).AUTHORIZATION).toBe("[REDACTED]");
    expect((out.nested as Record<string, unknown>).ok).toBe(2);
    const arr = out.arr as Array<Record<string, unknown>>;
    expect(arr[0].token).toBe("[REDACTED]");
    expect(arr[1].ok).toBe(3);
  });

  it("passes through non-objects", () => {
    expect(redactNotificationJson("plain")).toBe("plain");
    expect(redactNotificationJson(42)).toBe(42);
    expect(redactNotificationJson(null)).toBeNull();
  });
});

describe("canonicalizeNotificationJson", () => {
  it("sorts keys deterministically at every depth", () => {
    const a = canonicalizeNotificationJson({ b: 1, a: { z: 2, y: 1 } });
    const b = canonicalizeNotificationJson({ a: { y: 1, z: 2 }, b: 1 });
    expect(a).toBe(b);
    expect(a).toBe('{"a":{"y":1,"z":2},"b":1}');
  });
});

describe("template rendering", () => {
  it("extracts unique top-level variable names", () => {
    expect(extractTemplateVariables("Hi {{name}}, {{name}} again — {{deep.value}}")).toEqual([
      "deep",
      "name",
    ]);
  });

  it("renders variables and substitutes missing with empty string", () => {
    expect(renderNotificationTemplate("Hi {{name}}!", { name: "Ann" })).toBe("Hi Ann!");
    expect(renderNotificationTemplate("Hi {{missing}}!", {})).toBe("Hi !");
    expect(renderNotificationTemplate("v={{o.n}}", { o: { n: 42 } })).toBe("v=42");
  });

  it("validates required variable presence", () => {
    expect(() => validateTemplateVariables({}, ["name"])).toThrow(NotificationValidationError);
    expect(() => validateTemplateVariables({ "bad-key": 1 }, [])).toThrow(
      NotificationValidationError,
    );
    validateTemplateVariables({ name: "x" }, ["name"]);
  });
});

describe("URL safety", () => {
  it("accepts https, http, and internal relative paths", () => {
    expect(isSafeNotificationActionUrl("https://example.com/x")).toBe(true);
    expect(isSafeNotificationActionUrl("http://example.com")).toBe(true);
    expect(isSafeNotificationActionUrl("/dashboard/x")).toBe(true);
  });

  it("rejects dangerous schemes and malformed values", () => {
    expect(isSafeNotificationActionUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeNotificationActionUrl("data:text/html,x")).toBe(false);
    expect(isSafeNotificationActionUrl("//evil.com")).toBe(false);
    expect(isSafeNotificationActionUrl(" http://x ")).toBe(false);
    expect(isSafeNotificationActionUrl("")).toBe(false);
  });
});

describe("locale & quiet hours", () => {
  it("validates locale tags", () => {
    expect(isValidLocaleTag("vi-VN")).toBe(true);
    expect(isValidLocaleTag("en-US")).toBe(true);
    expect(isValidLocaleTag("VI")).toBe(false);
    expect(isValidLocaleTag("english")).toBe(false);
    expect(normalizeLocale("bogus")).toBe("vi-VN");
    expect(normalizeLocale("en-US")).toBe("en-US");
  });

  it("validates quiet-hours times", () => {
    expect(isValidQuietHoursTime("22:00")).toBe(true);
    expect(isValidQuietHoursTime("22:00:00")).toBe(true);
    expect(isValidQuietHoursTime("24:00")).toBe(false);
    expect(isValidQuietHoursTime("22:60")).toBe(false);
  });

  it("computes windows across midnight in UTC", () => {
    const at = new Date("2026-07-18T22:30:00Z"); // 22:30 in UTC
    expect(
      isWithinQuietHours({ enabled: true, start: "22:00", end: "06:00", timezone: "UTC", at }),
    ).toBe(true);
    expect(
      isWithinQuietHours({ enabled: true, start: "23:00", end: "06:00", timezone: "UTC", at }),
    ).toBe(false);
    expect(
      isWithinQuietHours({ enabled: false, start: "22:00", end: "06:00", timezone: "UTC", at }),
    ).toBe(false);
  });
});
