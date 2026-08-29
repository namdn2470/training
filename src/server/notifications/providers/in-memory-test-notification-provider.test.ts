import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { InMemoryTestNotificationProvider } from "./in-memory-test-notification-provider.server";
import type { NotificationDispatch } from "./notification-provider.server";

const originalEnv = process.env.NODE_ENV;
beforeAll(() => {
  process.env.NODE_ENV = "test";
});
afterAll(() => {
  process.env.NODE_ENV = originalEnv;
});

const dispatch: NotificationDispatch = {
  deliveryId: "d1",
  notificationId: "n1",
  recipientId: "r1",
  tenantId: null,
  channel: "EMAIL",
  attemptNumber: 1,
  typeKey: "test.v1",
  subject: "s",
  body: "b",
  actionUrl: null,
  target: "a@b",
  locale: "vi-VN",
  variables: {},
  correlationId: null,
};

describe("InMemoryTestNotificationProvider", () => {
  it("refuses construction outside NODE_ENV=test", () => {
    process.env.NODE_ENV = "production";
    expect(() => new InMemoryTestNotificationProvider("EMAIL")).toThrow(/NODE_ENV=test/);
    process.env.NODE_ENV = "test";
  });

  it("delivers scripted DEFAULT outcome and records the call", async () => {
    const p = new InMemoryTestNotificationProvider("EMAIL");
    const controller = new AbortController();
    const r = await p.send(dispatch, { timeoutMs: 1000, signal: controller.signal });
    expect(r.outcome).toBe("DELIVERED");
    expect(p.calls()).toHaveLength(1);
    expect(p.calls()[0].dispatch.deliveryId).toBe("d1");
  });

  it("consumes scripted outcomes in FIFO order", async () => {
    const p = new InMemoryTestNotificationProvider("SMS");
    p.scriptMany([{ outcome: "FAILED_RETRYABLE", errorCode: "e1" }, { outcome: "DELIVERED" }]);
    const c = new AbortController();
    const r1 = await p.send(dispatch, { timeoutMs: 1000, signal: c.signal });
    const r2 = await p.send(dispatch, { timeoutMs: 1000, signal: c.signal });
    expect(r1.outcome).toBe("FAILED_RETRYABLE");
    expect(r2.outcome).toBe("DELIVERED");
  });

  it("returns CANCELLED when signal aborts before send", async () => {
    const p = new InMemoryTestNotificationProvider("PUSH");
    const c = new AbortController();
    c.abort();
    const r = await p.send(dispatch, { timeoutMs: 1000, signal: c.signal });
    expect(r.outcome).toBe("CANCELLED");
  });

  it("respects abort during scripted delay", async () => {
    const p = new InMemoryTestNotificationProvider("WEBHOOK");
    p.script({ outcome: "DELIVERED", delayMs: 500 });
    const c = new AbortController();
    setTimeout(() => c.abort(), 20);
    const r = await p.send(dispatch, { timeoutMs: 2000, signal: c.signal });
    expect(r.outcome).toBe("CANCELLED");
  });
});
