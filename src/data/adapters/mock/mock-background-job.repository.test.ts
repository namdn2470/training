import { describe, expect, it } from "vitest";
import { createMockBackgroundJobRepository } from "./mock-background-job.repository";
import type { BackgroundJobDetail } from "@/domain/entities/background-job";

const job = (overrides: Partial<BackgroundJobDetail>): BackgroundJobDetail => ({
  id: overrides.id ?? "job-1",
  tenantId: null,
  facilityId: null,
  jobKey: "platform.audit.verify.v1",
  jobName: "platform.audit.verify",
  jobVersion: 1,
  jobCategory: "AUDIT",
  queueName: "default",
  priority: "NORMAL",
  status: "PENDING",
  correlationId: null,
  sourceType: "APPLICATION",
  sourceEventId: null,
  sourceScheduleId: null,
  attemptCount: 0,
  maxAttempts: 5,
  scheduledFor: null,
  availableAt: "2026-07-18T00:00:00Z",
  deadlineAt: null,
  claimedAt: null,
  startedAt: null,
  completedAt: null,
  failedAt: null,
  deadLetteredAt: null,
  lastErrorCode: null,
  lastErrorSummary: null,
  payloadHash: "0".repeat(64),
  jobHash: "0".repeat(64),
  createdAt: "2026-07-18T00:00:00Z",
  updatedAt: "2026-07-18T00:00:00Z",
  payload: {},
  headers: {},
  metadata: {},
  idempotencyKey: null,
  deduplicationKey: null,
  progressPercent: null,
  progressMessage: null,
  resultSummary: null,
  resultHash: null,
  ...overrides,
});

describe("MockBackgroundJobRepository", () => {
  it("filters listJobs by status", async () => {
    const repo = createMockBackgroundJobRepository({
      jobs: [job({ id: "a", status: "PENDING" }), job({ id: "b", status: "SUCCEEDED" })],
    });
    const r = await repo.listJobs({ status: "SUCCEEDED" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.map((j) => j.id)).toEqual(["b"]);
  });

  it("returns dead letters", async () => {
    const repo = createMockBackgroundJobRepository({
      jobs: [job({ id: "a", status: "DEAD_LETTER" }), job({ id: "b", status: "RUNNING" })],
    });
    const r = await repo.listDeadLetters();
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.map((j) => j.id)).toEqual(["a"]);
  });

  it("computes statistics", async () => {
    const repo = createMockBackgroundJobRepository({
      jobs: [
        job({ id: "a", status: "PENDING" }),
        job({ id: "b", status: "PENDING" }),
        job({ id: "c", status: "FAILED" }),
      ],
    });
    const r = await repo.getStatistics();
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.total).toBe(3);
      expect(r.value.byStatus.PENDING).toBe(2);
      expect(r.value.byStatus.FAILED).toBe(1);
    }
  });
});
