import { describe, it, expect } from "vitest";
import { createMockIntegrationEventRepository } from "@/data/adapters/mock/mock-integration-event.repository";
import {
  redactIntegrationPayloadClient,
  type IntegrationEvent,
} from "@/domain/entities/integration-event";

const evt = (over: Partial<IntegrationEvent>): IntegrationEvent => ({
  id: "e1",
  eventType: "rbac.role.granted",
  eventVersion: 1,
  eventCategory: "RBAC",
  classification: "INTERNAL",
  aggregateType: "user_role_assignment",
  aggregateId: "a1",
  aggregateVersion: 1,
  tenantId: "t1",
  facilityId: null,
  departmentId: null,
  actorUserId: "u1",
  actorAuthUserId: "au1",
  correlationId: null,
  causationId: null,
  requestId: null,
  payload: {},
  metadata: {},
  payloadHash: "0".repeat(64),
  eventHash: "a".repeat(64),
  status: "PENDING",
  priority: "NORMAL",
  attempts: 0,
  maxAttempts: 10,
  availableAt: "2026-07-18T10:00:00Z",
  claimedBy: null,
  claimedAt: null,
  leaseExpiresAt: null,
  lastErrorCode: null,
  lastErrorMessage: null,
  succeededAt: null,
  failedAt: null,
  deadLetteredAt: null,
  nextRetryAt: null,
  outboxModelVersion: 1,
  occurredAt: "2026-07-18T10:00:00Z",
  recordedAt: "2026-07-18T10:00:00Z",
  updatedAt: "2026-07-18T10:00:00Z",
  rowVersion: 1,
  ...over,
});

describe("integration event domain helpers", () => {
  it("redacts sensitive keys recursively", () => {
    const redacted = redactIntegrationPayloadClient({
      username: "alice",
      password: "hunter2",
      nested: { access_token: "x", medical_record: "y", ok: 1 },
      list: [{ jwt: "z" }],
    }) as Record<string, unknown>;
    expect(redacted.password).toBe("[REDACTED]");
    const nested = redacted.nested as Record<string, unknown>;
    expect(nested.access_token).toBe("[REDACTED]");
    expect(nested.medical_record).toBe("[REDACTED]");
    expect(nested.ok).toBe(1);
    const list = redacted.list as Array<Record<string, unknown>>;
    expect(list[0].jwt).toBe("[REDACTED]");
  });
});

describe("mock integration event repository", () => {
  it("filters, sorts, paginates", async () => {
    const repo = createMockIntegrationEventRepository({
      events: [
        evt({ id: "e1", recordedAt: "2026-07-18T10:00:00Z", status: "PENDING" }),
        evt({ id: "e2", recordedAt: "2026-07-18T11:00:00Z", status: "SUCCEEDED" }),
        evt({ id: "e3", recordedAt: "2026-07-18T12:00:00Z", status: "PENDING" }),
      ],
    });
    const res = await repo.listEvents({ status: "PENDING", limit: 10 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.map((e) => e.id)).toEqual(["e3", "e1"]);

    const stats = await repo.getStatistics({});
    expect(stats.ok).toBe(true);
    if (!stats.ok) return;
    expect(stats.value.total).toBe(3);
    expect(stats.value.byStatus.PENDING).toBe(2);
    expect(stats.value.byStatus.SUCCEEDED).toBe(1);
  });

  it("returns delivery attempts filtered by event", async () => {
    const repo = createMockIntegrationEventRepository({
      attempts: [
        {
          id: "d1",
          eventId: "e1",
          attemptNumber: 1,
          status: "FAILED",
          workerId: "w1",
          startedAt: "2026-07-18T10:00:00Z",
          finishedAt: "2026-07-18T10:00:01Z",
          durationMs: 100,
          errorCode: "X",
          errorMessage: "boom",
          metadata: {},
        },
        {
          id: "d2",
          eventId: "e2",
          attemptNumber: 1,
          status: "SUCCEEDED",
          workerId: "w1",
          startedAt: "2026-07-18T10:05:00Z",
          finishedAt: "2026-07-18T10:05:01Z",
          durationMs: 50,
          errorCode: null,
          errorMessage: null,
          metadata: {},
        },
      ],
    });
    const r = await repo.listDeliveryAttempts("e1");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toHaveLength(1);
    expect(r.value[0].status).toBe("FAILED");
  });

  it("registry returns fixture rows", async () => {
    const repo = createMockIntegrationEventRepository({
      registry: [
        {
          id: "t1",
          typeCode: "rbac.role.granted",
          version: 1,
          category: "RBAC",
          classification: "INTERNAL",
          aggregateType: "user_role_assignment",
          description: "d",
          status: "ACTIVE",
          isSystem: true,
        },
      ],
    });
    const r = await repo.getRegistry();
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toHaveLength(1);
    expect(r.value[0].typeCode).toBe("rbac.role.granted");
  });
});
