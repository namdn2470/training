import { describe, expect, it } from "vitest";
import { createMockTrainingAttendanceRepository } from "./mock-training-attendance.repository";

const TENANT = "tenant-1";
const CLASS = "class-1";

describe("mock-training-attendance.repository", () => {
  it("upserts, lists by enrollments, and returns stable id on second write", async () => {
    const repo = createMockTrainingAttendanceRepository({
      enrollments: { "enr-1": { class_id: CLASS, tenant_id: TENANT } },
    });
    const a = await repo.upsertAttendance({
      tenant_id: TENANT,
      enrollment_id: "enr-1",
      session_number: 1,
      session_date: "2026-01-01",
      status: "PRESENT",
      note: null,
    });
    const b = await repo.upsertAttendance({
      tenant_id: TENANT,
      enrollment_id: "enr-1",
      session_number: 1,
      session_date: "2026-01-01",
      status: "LATE",
      note: "traffic",
    });
    expect(a.id).toBe(b.id);
    const rows = await repo.listByEnrollments(["enr-1"], 1);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.status).toBe("LATE");
    expect(rows[0]?.note).toBe("traffic");
  });

  it("listByClass filters by tenant/class/session via enrollment lookup", async () => {
    const repo = createMockTrainingAttendanceRepository({
      enrollments: {
        "enr-1": { class_id: CLASS, tenant_id: TENANT },
        "enr-2": { class_id: "other", tenant_id: TENANT },
      },
    });
    await repo.upsertAttendance({
      tenant_id: TENANT,
      enrollment_id: "enr-1",
      session_number: 1,
      session_date: null,
      status: "PRESENT",
      note: null,
    });
    await repo.upsertAttendance({
      tenant_id: TENANT,
      enrollment_id: "enr-1",
      session_number: 2,
      session_date: null,
      status: "ABSENT",
      note: null,
    });
    await repo.upsertAttendance({
      tenant_id: TENANT,
      enrollment_id: "enr-2",
      session_number: 1,
      session_date: null,
      status: "PRESENT",
      note: null,
    });
    const all = await repo.listByClass(TENANT, CLASS);
    expect(all).toHaveLength(2);
    const s1 = await repo.listByClass(TENANT, CLASS, { sessionNumber: 1 });
    expect(s1).toHaveLength(1);
    expect(s1[0]?.enrollment_id).toBe("enr-1");
  });

  it("delete removes the row and history filters/limits work", async () => {
    const repo = createMockTrainingAttendanceRepository();
    const { id } = await repo.upsertAttendance({
      tenant_id: TENANT,
      enrollment_id: "enr-1",
      session_number: 1,
      session_date: null,
      status: "PRESENT",
      note: null,
    });
    await repo.insertHistory({
      tenant_id: TENANT,
      attendance_id: id,
      enrollment_id: "enr-1",
      class_id: CLASS,
      student_id: "stu-1",
      session_number: 1,
      session_date: null,
      action: "created",
      previous_status: null,
      new_status: "PRESENT",
      previous_note: null,
      new_note: null,
      actor_id: null,
      actor_email: "a@x",
    });
    await repo.insertHistory({
      tenant_id: TENANT,
      attendance_id: null,
      enrollment_id: "enr-1",
      class_id: CLASS,
      student_id: "stu-1",
      session_number: 2,
      session_date: null,
      action: "created",
      previous_status: null,
      new_status: "ABSENT",
      previous_note: null,
      new_note: null,
      actor_id: null,
      actor_email: "a@x",
    });
    await repo.deleteAttendance(id);
    const rows = await repo.listByEnrollments(["enr-1"], 1);
    expect(rows).toHaveLength(0);

    const all = await repo.listHistory({ classId: CLASS });
    expect(all).toHaveLength(2);
    const only1 = await repo.listHistory({ classId: CLASS, sessionNumber: 1 });
    expect(only1).toHaveLength(1);
    expect(only1[0]?.session_number).toBe(1);
  });
});
