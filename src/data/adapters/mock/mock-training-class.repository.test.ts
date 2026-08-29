import { describe, it, expect } from "vitest";
import { createMockTrainingClassRepository } from "@/data/adapters/mock/mock-training-class.repository";

const T = "tenant-1";

describe("mock-training-class classes CRUD", () => {
  it("insert then list is tenant-scoped; update patches fields; delete removes", async () => {
    const repo = createMockTrainingClassRepository();
    await repo.insertClass(T, { code: "C1", name: "Lớp 1", total_sessions: 5 });
    await repo.insertClass("tenant-2", { code: "X", name: "X" });
    const rows = await repo.listClasses(T);
    expect(rows).toHaveLength(1);
    expect(rows[0].total_sessions).toBe(5);
    await repo.updateClass(rows[0].id, { name: "Lớp 1 v2" });
    expect((await repo.listClasses(T))[0].name).toBe("Lớp 1 v2");
    await repo.deleteClass(rows[0].id);
    expect(await repo.listClasses(T)).toHaveLength(0);
    expect(await repo.listClasses("tenant-2")).toHaveLength(1);
  });

  it("getClassById returns the row and update ignores tenant_id hijack", async () => {
    const repo = createMockTrainingClassRepository();
    await repo.insertClass(T, { code: "C1", name: "Lớp 1" });
    const [created] = await repo.listClasses(T);
    const byId = await repo.getClassById(created.id);
    expect(byId?.name).toBe("Lớp 1");
    expect(await repo.getClassById("missing")).toBeNull();

    await repo.updateClass(created.id, {
      name: "Lớp 1 v2",
      tenant_id: "hijack",
    } as never);
    const after = await repo.getClassById(created.id);
    expect(after?.name).toBe("Lớp 1 v2");
    expect(after?.tenant_id).toBe(T);
  });
});

describe("mock-training-class lecturers CRUD", () => {
  it("insert defaults status ACTIVE and lists tenant-scoped", async () => {
    const repo = createMockTrainingClassRepository();
    await repo.insertLecturer(T, { code: "L1", full_name: "Nguyễn Văn A" });
    const rows = await repo.listLecturers(T);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("ACTIVE");
    await repo.updateLecturer(rows[0].id, { title: "TS" });
    expect((await repo.listLecturers(T))[0].title).toBe("TS");
    await repo.deleteLecturer(rows[0].id);
    expect(await repo.listLecturers(T)).toHaveLength(0);
  });

  it("getLecturerById returns the row", async () => {
    const repo = createMockTrainingClassRepository();
    await repo.insertLecturer(T, { code: "L1", full_name: "Nguyễn Văn A" });
    const [row] = await repo.listLecturers(T);
    expect((await repo.getLecturerById(row.id))?.full_name).toBe("Nguyễn Văn A");
  });
});

describe("mock-training-class assignments", () => {
  it("assign hydrates lecturer snapshot; update role; unassign removes", async () => {
    const repo = createMockTrainingClassRepository();
    await repo.insertLecturer(T, { code: "L1", full_name: "Trần B", title: "PGS" });
    const [lec] = await repo.listLecturers(T);
    await repo.assignLecturer(T, {
      classId: "class-1",
      lecturerId: lec.id,
      role: "LEAD",
    });
    const list = await repo.listClassLecturers(T, "class-1");
    expect(list).toHaveLength(1);
    expect(list[0].lecturer.full_name).toBe("Trần B");
    expect(list[0].role).toBe("LEAD");
    await repo.updateClassLecturerRole(list[0].id, "ASSISTANT");
    expect((await repo.listClassLecturers(T, "class-1"))[0].role).toBe("ASSISTANT");
    await repo.unassignLecturer(list[0].id);
    expect(await repo.listClassLecturers(T, "class-1")).toHaveLength(0);
  });
});

describe("mock-training-class sessions", () => {
  it("upsert without id creates, with id updates; listSessions filters by classId when provided", async () => {
    const repo = createMockTrainingClassRepository();
    const base = {
      class_id: "class-1",
      lecturer_id: null,
      facility_id: null,
      session_no: 1,
      title: "Buổi 1",
      location: null,
      start_at: "2025-01-01T08:00:00Z",
      end_at: "2025-01-01T10:00:00Z",
      status: "SCHEDULED" as const,
      notes: null,
    };
    await repo.upsertSession(T, base);
    await repo.upsertSession(T, { ...base, class_id: "class-2", session_no: 2, title: "Khác" });
    const all = await repo.listSessions(T, null);
    const only1 = await repo.listSessions(T, "class-1");
    expect(all).toHaveLength(2);
    expect(only1).toHaveLength(1);
    const [s] = only1;
    await repo.upsertSession(T, { ...base, id: s.id, title: "Buổi 1 v2" });
    expect((await repo.listSessions(T, "class-1"))[0].title).toBe("Buổi 1 v2");
    await repo.deleteSession(s.id);
    expect(await repo.listSessions(T, "class-1")).toHaveLength(0);
    expect(await repo.getSessionById(s.id)).toBeNull();
  });
});
