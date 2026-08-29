import { describe, it, expect } from "vitest";
import {
  ConsumerNotAdoptedError,
  createDefaultNotificationEventBindings,
  createNotificationEventBindingRegistry,
} from "./event-binding-registry.server";

describe("NotificationEventBindingRegistry", () => {
  it("registers and resolves bindings by (eventKey, version)", () => {
    const r = createNotificationEventBindingRegistry();
    r.register({
      eventKey: "x.y",
      eventVersion: 1,
      notificationTypeKey: "n.k",
      description: "test",
    });
    expect(r.resolve("x.y", 1)?.notificationTypeKey).toBe("n.k");
    expect(r.resolve("x.y", 2)).toBeNull();
    expect(r.resolve("z", 1)).toBeNull();
  });

  it("rejects duplicate bindings for the same key+version", () => {
    const r = createNotificationEventBindingRegistry();
    r.register({ eventKey: "x.y", eventVersion: 1, notificationTypeKey: "n.k", description: "a" });
    expect(() =>
      r.register({
        eventKey: "x.y",
        eventVersion: 1,
        notificationTypeKey: "n.k2",
        description: "b",
      }),
    ).toThrow(/duplicate binding/);
  });

  it("marks every seed binding INACTIVE_PENDING_CONSUMER at bootstrap", () => {
    const r = createDefaultNotificationEventBindings();
    expect(r.size()).toBeGreaterThan(0);
    expect(r.allInactive()).toBe(true);
    expect(r.isConsumerAdopted()).toBe(false);
    for (const b of r.list()) expect(b.activationStatus).toBe("INACTIVE_PENDING_CONSUMER");
  });

  it("seeds the expected default bindings", () => {
    const r = createDefaultNotificationEventBindings();
    expect(r.resolve("audit.integrity.failure", 1)?.priorityOverride).toBe("URGENT");
    expect(r.resolve("referral.request.submitted", 1)?.classification).toBe("SENSITIVE");
  });

  it("refuses to activate until the consumer has been adopted", () => {
    const r = createDefaultNotificationEventBindings();
    expect(() => r.activate("certificate.issued", 1)).toThrow(ConsumerNotAdoptedError);
  });

  it("activates a binding after consumer adoption", () => {
    const r = createDefaultNotificationEventBindings();
    r.adoptConsumer("notification.event.consumer.v1");
    expect(r.isConsumerAdopted()).toBe(true);
    const b = r.activate("certificate.issued", 1);
    expect(b.activationStatus).toBe("ACTIVE");
    expect(r.activeCount()).toBe(1);
    expect(r.allInactive()).toBe(false);
  });

  it("allows deactivating an active binding back to DEACTIVATED", () => {
    const r = createDefaultNotificationEventBindings();
    r.adoptConsumer("notification.event.consumer.v1");
    r.activate("certificate.issued", 1);
    const b = r.deactivate("certificate.issued", 1);
    expect(b.activationStatus).toBe("DEACTIVATED");
    expect(r.activeCount()).toBe(0);
  });

  it("refuses re-adoption under a different consumer code", () => {
    const r = createDefaultNotificationEventBindings();
    r.adoptConsumer("notification.event.consumer.v1");
    expect(() => r.adoptConsumer("other.consumer")).toThrow(/already adopted/);
    // Same code is idempotent
    expect(() => r.adoptConsumer("notification.event.consumer.v1")).not.toThrow();
  });
});
