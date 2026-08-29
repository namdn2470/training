import { describe, it, expect } from "vitest";
import { createMockAuditRepository } from "@/data/adapters/mock/mock-audit.repository";
import {
  canonicalizeAuditJson,
  redactSensitiveClient,
  type AuditEvent,
} from "@/domain/entities/audit-event";

const evt = (over: Partial<AuditEvent>): AuditEvent => ({
  id: "e1",
  tenantId: "t1",
  facilityId: null,
  departmentId: null,
  eventType: "rbac.role.granted",
  eventCategory: "RBAC",
  severity: "INFO",
  action: "role.grant",
  outcome: "SUCCESS",
  actorUserId: "u1",
  actorAuthUserId: "a1",
  actorType: "USER",
  actorDisplayNameSnapshot: null,
  actorRolesSnapshot: [],
  actorPermissionsSnapshot: [],
  subjectType: null,
  subjectId: null,
  resourceType: null,
  resourceId: null,
  resourceNameSnapshot: null,
  correlationId: null,
  causationId: null,
  requestId: null,
  requestMethod: null,
  requestRoute: null,
  changeSummary: null,
  occurredAt: "2026-07-18T10:00:00Z",
  recordedAt: "2026-07-18T10:00:00Z",
  authorizationModelVersion: 1,
  auditModelVersion: 1,
  previousHash: "0".repeat(64),
  eventHash: "a".repeat(64),
  ...over,
});

describe("audit domain helpers", () => {
  it("redacts sensitive keys recursively", () => {
    const redacted = redactSensitiveClient({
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

  it("canonicalizes JSON with sorted keys", () => {
    const a = canonicalizeAuditJson({ b: 1, a: 2 });
    const b = canonicalizeAuditJson({ a: 2, b: 1 });
    expect(a).toBe(b);
    expect(a).toBe('{"a":2,"b":1}');
  });
});

describe("mock audit repository", () => {
  it("filters and paginates", async () => {
    const repo = createMockAuditRepository({
      events: [
        evt({ id: "e1", recordedAt: "2026-07-18T10:00:00Z", eventCategory: "RBAC" }),
        evt({
          id: "e2",
          recordedAt: "2026-07-18T11:00:00Z",
          eventCategory: "SECURITY",
          severity: "HIGH",
        }),
        evt({ id: "e3", recordedAt: "2026-07-18T12:00:00Z", eventCategory: "RBAC" }),
      ],
    });
    const res = await repo.listEvents({ category: "RBAC", limit: 10 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.map((e) => e.id)).toEqual(["e3", "e1"]);

    const stats = await repo.getStatistics({});
    expect(stats.ok).toBe(true);
    if (!stats.ok) return;
    expect(stats.value.total).toBe(3);
    expect(stats.value.byCategory.RBAC).toBe(2);
    expect(stats.value.bySeverity.HIGH).toBe(1);
  });

  it("returns integrity summary shape", async () => {
    const repo = createMockAuditRepository({ events: [] });
    const r = await repo.verifyChain(null);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.tenantKey).toBe("__global__");
    expect(r.value.headHash).toHaveLength(64);
  });
});
