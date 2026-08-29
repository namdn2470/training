import { describe, it, expect } from "vitest";
import { createNotificationProviderRegistry } from "./notification-provider-registry.server";
import { NoopNotificationProvider } from "./noop-notification-provider.server";

describe("NotificationProviderRegistry", () => {
  it("registers exactly one provider per channel", () => {
    const r = createNotificationProviderRegistry();
    r.register(new NoopNotificationProvider("EMAIL"));
    expect(r.has("EMAIL")).toBe(true);
    expect(r.size()).toBe(1);
    expect(r.resolve("EMAIL")).not.toBeNull();
  });

  it("rejects duplicate channel registrations", () => {
    const r = createNotificationProviderRegistry();
    r.register(new NoopNotificationProvider("EMAIL"));
    expect(() => r.register(new NoopNotificationProvider("EMAIL"))).toThrow(
      /already has a provider/,
    );
  });

  it("rejects duplicate providerCode across channels", () => {
    const r = createNotificationProviderRegistry();
    // Force same providerCode by hand-crafting a provider.
    r.register({
      channel: "EMAIL",
      providerCode: "dup.code",
      send: async () => ({
        outcome: "DELIVERED",
        providerCode: "dup.code",
        providerMessageId: null,
        errorCode: null,
        errorMessage: null,
        durationMs: 0,
      }),
    });
    expect(() =>
      r.register({
        channel: "SMS",
        providerCode: "dup.code",
        send: async () => ({
          outcome: "DELIVERED",
          providerCode: "dup.code",
          providerMessageId: null,
          errorCode: null,
          errorMessage: null,
          durationMs: 0,
        }),
      }),
    ).toThrow(/already registered/);
  });

  it("fails closed for unregistered channel (resolve returns null)", () => {
    const r = createNotificationProviderRegistry();
    r.register(new NoopNotificationProvider("EMAIL"));
    expect(r.resolve("SMS")).toBeNull();
  });

  it("prevents registration after freeze()", () => {
    const r = createNotificationProviderRegistry();
    r.register(new NoopNotificationProvider("EMAIL"));
    r.freeze();
    expect(r.isFrozen()).toBe(true);
    expect(() => r.register(new NoopNotificationProvider("SMS"))).toThrow(/after freeze/);
  });
});
