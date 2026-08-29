import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createNotificationDispatchHandler } from "./notification-delivery-dispatch";
import { createNotificationExpirationHandler } from "./notification-expiration";
import { NotificationDeliveryService } from "../../notifications/notification-delivery-service.server";
import { createNotificationProviderRegistry } from "../../notifications/providers/notification-provider-registry.server";
import { InMemoryTestNotificationProvider } from "../../notifications/providers/in-memory-test-notification-provider.server";
import type { BackgroundHandlerContext } from "../job-handler-registry";
import type {
  DeliveryClaim,
  NotificationDeliveryRepository,
} from "../../notifications/contracts/notification-delivery.server";
import { ok } from "@/application/common";

const originalEnv = process.env.NODE_ENV;
beforeAll(() => {
  process.env.NODE_ENV = "test";
});
afterAll(() => {
  process.env.NODE_ENV = originalEnv;
});

function makeCtx(payload: Record<string, unknown>): BackgroundHandlerContext {
  const ac = new AbortController();
  return {
    jobId: "j1",
    jobKey: "notification.dispatch.v1",
    jobVersion: 1,
    attemptNumber: 1,
    tenantId: null,
    correlationId: null,
    payload,
    headers: {},
    deadlineAt: null,
    leaseVersion: 1,
    async reportProgress() {},
    signal: ac.signal,
  };
}

describe("notification.dispatch.v1 handler", () => {
  const claim: DeliveryClaim = {
    deliveryId: "d1",
    notificationId: "n1",
    recipientId: "r1",
    channel: "EMAIL",
    attemptNumber: 1,
    leaseExpiresAt: new Date(Date.now() + 60_000).toISOString(),
  };
  const repo: NotificationDeliveryRepository = {
    async claim() {
      return ok([claim]);
    },
    async recordAttempt() {
      return ok(undefined);
    },
    async extendLease() {
      return ok(new Date().toISOString());
    },
  };

  function buildService() {
    const registry = createNotificationProviderRegistry();
    const provider = new InMemoryTestNotificationProvider("EMAIL");
    provider.script({ outcome: "DELIVERED" });
    registry.register(provider);
    return new NotificationDeliveryService({
      repository: repo,
      registry,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
      resolver: {
        resolve: async (c) => ({
          deliveryId: c.deliveryId,
          notificationId: c.notificationId,
          recipientId: c.recipientId,
          tenantId: null,
          channel: c.channel,
          attemptNumber: c.attemptNumber,
          typeKey: "t.v1",
          subject: "s",
          body: "b",
          actionUrl: null,
          target: "a@b",
          locale: "vi-VN",
          variables: {},
          correlationId: null,
        }),
      },
    });
  }

  it("rejects an invalid payload channel", async () => {
    const handler = createNotificationDispatchHandler({ resolveService: buildService });
    const result = await handler.execute(makeCtx({ channel: "NOT_A_CHANNEL" }));
    expect(result.outcome).toBe("FAILED_PERMANENT");
    if (result.outcome === "FAILED_PERMANENT") expect(result.errorCode).toBe("invalid_payload");
  });

  it("delegates to the delivery service and returns tallies", async () => {
    const handler = createNotificationDispatchHandler({ resolveService: buildService });
    const result = await handler.execute(makeCtx({ channel: "EMAIL" }));
    expect(result.outcome).toBe("SUCCEEDED");
    if (result.outcome === "SUCCEEDED") {
      expect(result.resultSummary).toMatchObject({
        channel: "EMAIL",
        claimed: 1,
        succeeded: 1,
      });
    }
  });
});

describe("notification.expire.v1 handler", () => {
  it("returns the expired count from the RPC", async () => {
    const handler = createNotificationExpirationHandler({
      resolveRpc: () => ({ expireDue: async (limit) => Math.min(limit, 42) }),
    });
    const result = await handler.execute(makeCtx({ limit: 100 }));
    expect(result.outcome).toBe("SUCCEEDED");
    if (result.outcome === "SUCCEEDED") {
      expect(result.resultSummary).toMatchObject({ expired: 42, limit: 100 });
    }
  });

  it("clamps limit to a sane default", async () => {
    let seenLimit = -1;
    const handler = createNotificationExpirationHandler({
      resolveRpc: () => ({
        expireDue: async (limit) => {
          seenLimit = limit;
          return 0;
        },
      }),
    });
    await handler.execute(makeCtx({}));
    expect(seenLimit).toBe(500);
  });

  it("maps RPC exceptions to FAILED_RETRYABLE", async () => {
    const handler = createNotificationExpirationHandler({
      resolveRpc: () => ({
        expireDue: async () => {
          throw new Error("db down");
        },
      }),
    });
    const result = await handler.execute(makeCtx({}));
    expect(result.outcome).toBe("FAILED_RETRYABLE");
  });
});
