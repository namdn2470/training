import { describe, expect, it } from "vitest";
import {
  validateBackgroundCronExpression,
  redactBackgroundJobPayloadClient,
  calculateBackgroundRetryDelaySeconds,
  isBackgroundJobStatus,
  isBackgroundJobPriority,
  isBackgroundWorkerStatus,
} from "./background-job";

describe("background-job domain", () => {
  it("validates 5-field cron expressions", () => {
    expect(validateBackgroundCronExpression("* * * * *")).toBe(true);
    expect(validateBackgroundCronExpression("*/5 * * * *")).toBe(true);
    expect(validateBackgroundCronExpression("0 0,12 * * 1-5")).toBe(true);
  });

  it("rejects invalid cron expressions", () => {
    expect(validateBackgroundCronExpression("")).toBe(false);
    expect(validateBackgroundCronExpression("bad")).toBe(false);
    expect(validateBackgroundCronExpression("* * * *")).toBe(false);
    expect(validateBackgroundCronExpression("60 * * * *")).toBe(false); // minute > 59
    expect(validateBackgroundCronExpression("* 24 * * *")).toBe(false); // hour > 23
    expect(validateBackgroundCronExpression("* * 32 * *")).toBe(false); // day > 31
  });

  it("redacts sensitive keys", () => {
    const out = redactBackgroundJobPayloadClient({
      password: "x",
      api_key: "y",
      nested: { access_token: "z", ok: 1 },
      ok: 2,
    }) as Record<string, unknown>;
    expect(out.password).toBe("[REDACTED]");
    expect(out.api_key).toBe("[REDACTED]");
    expect((out.nested as Record<string, unknown>).access_token).toBe("[REDACTED]");
    expect((out.nested as Record<string, unknown>).ok).toBe(1);
    expect(out.ok).toBe(2);
  });

  it("computes exponential retry delay bounded by max", () => {
    expect(calculateBackgroundRetryDelaySeconds(1, 30, 3600)).toBe(30);
    expect(calculateBackgroundRetryDelaySeconds(2, 30, 3600)).toBe(60);
    expect(calculateBackgroundRetryDelaySeconds(3, 30, 3600)).toBe(120);
    expect(calculateBackgroundRetryDelaySeconds(20, 30, 3600)).toBe(3600);
  });

  it("guards enum membership", () => {
    expect(isBackgroundJobStatus("PENDING")).toBe(true);
    expect(isBackgroundJobStatus("NONSENSE")).toBe(false);
    expect(isBackgroundJobPriority("CRITICAL")).toBe(true);
    expect(isBackgroundWorkerStatus("ACTIVE")).toBe(true);
    expect(isBackgroundWorkerStatus("HAPPY")).toBe(false);
  });
});
