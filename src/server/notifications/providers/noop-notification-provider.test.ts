import { describe, it, expect } from "vitest";
import { NoopNotificationProvider } from "./noop-notification-provider.server";
import type { NotificationDispatch } from "./notification-provider.server";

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

describe("NoopNotificationProvider", () => {
  it("always returns SUPPRESSED — never ACCEPTED or DELIVERED", async () => {
    const p = new NoopNotificationProvider("EMAIL");
    const controller = new AbortController();
    const r = await p.send(dispatch, { timeoutMs: 1000, signal: controller.signal });
    expect(r.outcome).toBe("SUPPRESSED");
    expect(r.providerCode).toBe("noop.suppressed");
    expect(r.errorCode).toBe("channel_not_configured");
  });

  it("carries the channel provided at construction", () => {
    const p = new NoopNotificationProvider("SMS");
    expect(p.channel).toBe("SMS");
  });
});
