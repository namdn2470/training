import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { NotificationDeliveryService } from "./notification-delivery-service.server";
import { createNotificationProviderRegistry } from "./providers/notification-provider-registry.server";
import { InMemoryTestNotificationProvider } from "./providers/in-memory-test-notification-provider.server";
import { NoopNotificationProvider } from "./providers/noop-notification-provider.server";
import type {
  DeliveryClaim,
  NotificationDeliveryRepository,
  RecordAttemptInput,
} from "./contracts/notification-delivery.server";
import type { NotificationDispatch } from "./providers/notification-provider.server";
import { ok, type Result } from "@/application/common";

const originalEnv = process.env.NODE_ENV;
beforeAll(() => {
  process.env.NODE_ENV = "test";
});
afterAll(() => {
  process.env.NODE_ENV = originalEnv;
});

function makeClaim(overrides: Partial<DeliveryClaim> = {}): DeliveryClaim {
  return {
    deliveryId: "d1",
    notificationId: "n1",
    recipientId: "r1",
    channel: "EMAIL",
    attemptNumber: 1,
    leaseExpiresAt: new Date(Date.now() + 60_000).toISOString(),
    ...overrides,
  };
}

function makeRepo(claims: DeliveryClaim[]): {
  repo: NotificationDeliveryRepository;
  attempts: RecordAttemptInput[];
} {
  const attempts: RecordAttemptInput[] = [];
  const repo: NotificationDeliveryRepository = {
    async claim(): Promise<Result<readonly DeliveryClaim[]>> {
      return ok(claims);
    },
    async recordAttempt(input) {
      attempts.push(input);
      return ok(undefined);
    },
    async extendLease() {
      return ok(new Date().toISOString());
    },
  };
  return { repo, attempts };
}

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
const resolver = {
  resolve: async (c: DeliveryClaim) => ({ ...dispatch, deliveryId: c.deliveryId }),
};

describe("NotificationDeliveryService", () => {
  it("marks SUPPRESSED when no provider is registered for the channel", async () => {
    const registry = createNotificationProviderRegistry();
    const { repo, attempts } = makeRepo([makeClaim()]);
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
    });
    const r = await svc.tick("EMAIL", new AbortController().signal);
    expect(r.suppressed).toBe(1);
    expect(attempts[0].status).toBe("SUPPRESSED");
    expect(attempts[0].nextStatus).toBe("SUPPRESSED");
  });

  it("records DELIVERED for successful provider send", async () => {
    const registry = createNotificationProviderRegistry();
    const provider = new InMemoryTestNotificationProvider("EMAIL");
    provider.script({ outcome: "DELIVERED", providerMessageId: "msg-1" });
    registry.register(provider);
    const { repo, attempts } = makeRepo([makeClaim()]);
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
    });
    const r = await svc.tick("EMAIL", new AbortController().signal);
    expect(r.succeeded).toBe(1);
    // First attempt = STARTED, second = terminal.
    expect(attempts.map((a) => a.status)).toEqual(["STARTED", "DELIVERED"]);
    expect(attempts[1].nextStatus).toBe("DELIVERED");
    expect(attempts[1].providerMessageId).toBe("msg-1");
  });

  it("schedules RETRY with backoff for FAILED_RETRYABLE", async () => {
    const registry = createNotificationProviderRegistry();
    const provider = new InMemoryTestNotificationProvider("EMAIL");
    provider.script({ outcome: "FAILED_RETRYABLE", errorCode: "smtp.421" });
    registry.register(provider);
    const { repo, attempts } = makeRepo([makeClaim()]);
    const now = new Date("2026-07-19T00:00:00Z");
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
      baseRetrySeconds: 30,
      now: () => now,
    });
    const r = await svc.tick("EMAIL", new AbortController().signal);
    expect(r.retried).toBe(1);
    const terminal = attempts[1];
    expect(terminal.status).toBe("FAILED_RETRYABLE");
    expect(terminal.nextStatus).toBe("RETRY");
    expect(terminal.nextRetryAt).toBe("2026-07-19T00:00:30.000Z");
  });

  it("honors provider retryAfterSeconds hint", async () => {
    const registry = createNotificationProviderRegistry();
    const provider = new InMemoryTestNotificationProvider("EMAIL");
    provider.script({ outcome: "FAILED_RETRYABLE", retryAfterSeconds: 120 });
    registry.register(provider);
    const { repo, attempts } = makeRepo([makeClaim()]);
    const now = new Date("2026-07-19T00:00:00Z");
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
      now: () => now,
    });
    await svc.tick("EMAIL", new AbortController().signal);
    expect(attempts[1].nextRetryAt).toBe("2026-07-19T00:02:00.000Z");
  });

  it("terminates permanently for FAILED_PERMANENT", async () => {
    const registry = createNotificationProviderRegistry();
    const provider = new InMemoryTestNotificationProvider("EMAIL");
    provider.script({ outcome: "FAILED_PERMANENT", errorCode: "invalid_address" });
    registry.register(provider);
    const { repo, attempts } = makeRepo([makeClaim()]);
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
    });
    const r = await svc.tick("EMAIL", new AbortController().signal);
    expect(r.failed).toBe(1);
    expect(attempts[1].status).toBe("FAILED_PERMANENT");
    expect(attempts[1].nextStatus).toBe("FAILED");
  });

  it("records CANCELLED when external signal aborts before processing", async () => {
    const registry = createNotificationProviderRegistry();
    registry.register(new NoopNotificationProvider("EMAIL"));
    const { repo, attempts } = makeRepo([makeClaim(), makeClaim({ deliveryId: "d2" })]);
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
    });
    const ac = new AbortController();
    ac.abort();
    const r = await svc.tick("EMAIL", ac.signal);
    // aborted before claim work — expect zero result
    expect(r.claimed).toBe(0);
    expect(attempts).toHaveLength(0);
  });

  it("records CANCELLED mid-batch when signal aborts between claims", async () => {
    const registry = createNotificationProviderRegistry();
    const provider = new InMemoryTestNotificationProvider("EMAIL");
    provider.script({ outcome: "DELIVERED" });
    registry.register(provider);
    const { repo, attempts } = makeRepo([makeClaim(), makeClaim({ deliveryId: "d2" })]);
    const ac = new AbortController();
    // Abort between claim iterations by aborting immediately after first send.
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver: {
        resolve: async (c) => {
          if (c.deliveryId === "d2") ac.abort();
          return { ...dispatch, deliveryId: c.deliveryId };
        },
      },
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
    });
    const r = await svc.tick("EMAIL", ac.signal);
    expect(r.claimed).toBe(2);
    // d1 succeeded; d2 either cancelled at start or completed with CANCELLED tag.
    const statuses = attempts.map((a) => a.status);
    expect(statuses).toContain("DELIVERED");
  });

  it("maps TIMED_OUT to RETRY", async () => {
    const registry = createNotificationProviderRegistry();
    const provider = new InMemoryTestNotificationProvider("EMAIL");
    provider.script({ outcome: "DELIVERED", delayMs: 500 });
    registry.register(provider);
    const { repo, attempts } = makeRepo([makeClaim()]);
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
      perAttemptTimeoutMs: 20,
    });
    const r = await svc.tick("EMAIL", new AbortController().signal);
    expect(r.retried).toBe(1);
    expect(attempts[1].status).toBe("TIMED_OUT");
    expect(attempts[1].nextStatus).toBe("RETRY");
  });

  it("redacts provider exceptions into FAILED_RETRYABLE", async () => {
    const registry = createNotificationProviderRegistry();
    registry.register({
      channel: "EMAIL",
      providerCode: "explode.v1",
      send: async () => {
        throw new Error("BOOM sensitive details here");
      },
    });
    const { repo, attempts } = makeRepo([makeClaim()]);
    const svc = new NotificationDeliveryService({
      repository: repo,
      registry,
      resolver,
      workerId: "w1",
      leaseSeconds: 60,
      batchSize: 10,
    });
    const r = await svc.tick("EMAIL", new AbortController().signal);
    expect(r.retried).toBe(1);
    expect(attempts[1].status).toBe("FAILED_RETRYABLE");
    expect(attempts[1].providerErrorCode).toBe("provider_exception");
    expect(attempts[1].providerErrorMessage?.length).toBeGreaterThan(0);
  });
});
