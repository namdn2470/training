import { describe, it, expect } from "vitest";
import { createMockTrainingResultRepository } from "./mock-training-result.repository";

describe("mock-training-result.repository", () => {
  it("inserts, updates, and deletes results", async () => {
    const repo = createMockTrainingResultRepository();
    const { id } = await repo.insertResult({
      tenant_id: "t1",
      enrollment_id: "e1",
      score: 8,
      grade: "GOOD",
      attendance_rate: 90,
      passed: true,
      note: null,
      finalized_at: null,
    });
    expect((await repo.listByEnrollments(["e1"]))[0].score).toBe(8);

    await repo.updateResult(id, {
      tenant_id: "t1",
      enrollment_id: "e1",
      score: 9,
      grade: "EXCELLENT",
      attendance_rate: 95,
      passed: true,
      note: "good",
      finalized_at: "2026-01-01",
    });
    expect((await repo.listByEnrollments(["e1"]))[0].grade).toBe("EXCELLENT");

    await repo.deleteResult(id);
    expect(await repo.listByEnrollments(["e1"])).toEqual([]);
  });

  it("upserts on duplicate enrollment_id instead of inserting a second row", async () => {
    const repo = createMockTrainingResultRepository();
    const first = await repo.insertResult({
      tenant_id: "t1",
      enrollment_id: "e1",
      score: 6,
      grade: "AVERAGE",
      attendance_rate: 80,
      passed: true,
      note: null,
      finalized_at: null,
    });
    const second = await repo.insertResult({
      tenant_id: "t1",
      enrollment_id: "e1",
      score: 9,
      grade: "EXCELLENT",
      attendance_rate: 95,
      passed: true,
      note: "retry",
      finalized_at: "2026-01-02",
    });
    expect(second.id).toBe(first.id);
    const rows = await repo.listByEnrollments(["e1"]);
    expect(rows).toHaveLength(1);
    expect(rows[0].score).toBe(9);
    expect(rows[0].note).toBe("retry");
  });

  it("joins enrollment labels for listByTenant", async () => {
    const repo = createMockTrainingResultRepository({
      enrollments: {
        e1: {
          tenant_id: "t1",
          student_code: "S1",
          student_name: "Alice",
          class_code: "C1",
          class_name: "Class 1",
        },
      },
    });
    await repo.insertResult({
      tenant_id: "t1",
      enrollment_id: "e1",
      score: 7,
      grade: "AVERAGE",
      attendance_rate: 80,
      passed: true,
      note: null,
      finalized_at: null,
    });
    const rows = await repo.listByTenant("t1");
    expect(rows[0].student_name).toBe("Alice");
    expect(rows[0].class_code).toBe("C1");
  });

  it("filters history by classId and enrollmentId", async () => {
    const repo = createMockTrainingResultRepository();
    await repo.insertHistory({
      tenant_id: "t1",
      result_id: null,
      enrollment_id: "e1",
      class_id: "c1",
      student_id: "s1",
      action: "created",
      previous_score: null,
      new_score: 8,
      previous_grade: null,
      new_grade: "GOOD",
      previous_attendance_rate: null,
      new_attendance_rate: 90,
      previous_passed: null,
      new_passed: true,
      previous_finalized_at: null,
      new_finalized_at: null,
      previous_note: null,
      new_note: null,
      actor_id: null,
      actor_email: "a@x",
    });
    await repo.insertHistory({
      tenant_id: "t1",
      result_id: null,
      enrollment_id: "e2",
      class_id: "c1",
      student_id: "s2",
      action: "created",
      previous_score: null,
      new_score: 5,
      previous_grade: null,
      new_grade: "PASS",
      previous_attendance_rate: null,
      new_attendance_rate: 70,
      previous_passed: null,
      new_passed: false,
      previous_finalized_at: null,
      new_finalized_at: null,
      previous_note: null,
      new_note: null,
      actor_id: null,
      actor_email: "a@x",
    });
    expect((await repo.listHistory({ classId: "c1" })).length).toBe(2);
    expect((await repo.listHistory({ classId: "c1", enrollmentId: "e1" })).length).toBe(1);
  });
});
