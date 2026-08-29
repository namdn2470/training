import { describe, it, expect } from "vitest";
import { createMockTrainingStudentRepository } from "@/data/adapters/mock/mock-training-student.repository";
import { createMockTrainingClassRepository } from "@/data/adapters/mock/mock-training-class.repository";
import type { TrainingClassRecord } from "@/data/contracts/training-class-repository";

const T = "tenant-1";

describe("mock-training-student students CRUD", () => {
  it("inserts with ACTIVE default and lists tenant-scoped", async () => {
    const repo = createMockTrainingStudentRepository();
    await repo.insertStudent(T, { code: "S1", full_name: "Học viên 1" });
    await repo.insertStudent("tenant-2", { code: "S2", full_name: "Học viên 2" });

    const rows = await repo.listStudents(T);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("ACTIVE");
  });

  it("updates nullable fields and deletes by id", async () => {
    const repo = createMockTrainingStudentRepository();
    await repo.insertStudent(T, { code: "S1", full_name: "Học viên 1", email: "a@example.com" });
    const [created] = await repo.listStudents(T);

    await repo.updateStudent(created.id, { email: null, job_title: "Điều dưỡng" });
    expect((await repo.listStudents(T))[0].email).toBeNull();
    expect((await repo.listStudents(T))[0].job_title).toBe("Điều dưỡng");

    await repo.deleteStudent(created.id);
    expect(await repo.listStudents(T)).toHaveLength(0);
  });

  it("getStudentById returns the row and update ignores tenant_id hijack", async () => {
    const repo = createMockTrainingStudentRepository();
    await repo.insertStudent(T, { code: "S1", full_name: "Học viên 1" });
    const [created] = await repo.listStudents(T);
    expect((await repo.getStudentById(created.id))?.code).toBe("S1");

    await repo.updateStudent(created.id, {
      full_name: "HV 1",
      tenant_id: "hijack",
    } as never);
    const after = await repo.getStudentById(created.id);
    expect(after?.full_name).toBe("HV 1");
    expect(after?.tenant_id).toBe(T);
  });
});

describe("mock-training-student enrollments", () => {
  it("enrolls one student and hydrates the student snapshot", async () => {
    const repo = createMockTrainingStudentRepository();
    await repo.insertStudent(T, { code: "S1", full_name: "Học viên 1", phone: "090" });
    const [student] = await repo.listStudents(T);

    await repo.enrollStudent(T, { classId: "class-1", studentId: student.id, note: "Ưu tiên" });
    const rows = await repo.listEnrollments(T, "class-1");

    expect(rows).toHaveLength(1);
    expect(rows[0].student.full_name).toBe("Học viên 1");
    expect(rows[0].note).toBe("Ưu tiên");
  });

  it("bulk enrolls, updates status, and deletes an enrollment", async () => {
    const repo = createMockTrainingStudentRepository();
    await repo.insertStudent(T, { code: "S1", full_name: "Học viên 1" });
    await repo.insertStudent(T, { code: "S2", full_name: "Học viên 2" });
    const students = await repo.listStudents(T);

    await repo.enrollStudentsBulk(
      T,
      "class-1",
      students.map((s) => s.id),
    );
    const rows = await repo.listEnrollments(T, "class-1");
    expect(rows).toHaveLength(2);

    await repo.updateEnrollmentStatus(rows[0].id, {
      status: "WITHDRAWN",
      withdrewAt: "2025-01-01T00:00:00Z",
      note: "Rút",
    });
    const updated = await repo.listEnrollments(T, "class-1");
    expect(updated[0].status).toBe("WITHDRAWN");
    expect(updated[0].withdrew_at).toBe("2025-01-01T00:00:00Z");

    await repo.deleteEnrollment(rows[0].id);
    expect(await repo.listEnrollments(T, "class-1")).toHaveLength(1);
    expect(await repo.getEnrollmentById(rows[0].id)).toBeNull();
    expect((await repo.getEnrollmentById(rows[1].id))?.student_id).toBe(students[1].id);
  });
});

describe("mock-training-student learning stats", () => {
  it("aggregates hours, sessions, and completion by student", async () => {
    const sharedClasses: TrainingClassRecord[] = [];
    const classRepo = createMockTrainingClassRepository(sharedClasses);
    const studentRepo = createMockTrainingStudentRepository(() => sharedClasses);

    await classRepo.insertClass(T, {
      code: "L1",
      name: "Lớp 1",
      mode: "IN_PERSON",
      total_hours: 16,
      total_sessions: 4,
      status: "COMPLETED",
    });
    await classRepo.insertClass(T, {
      code: "L2",
      name: "Lớp 2",
      mode: "ONLINE",
      total_hours: 8,
      total_sessions: 2,
      status: "OPEN",
    });
    const [cls1, cls2] = await classRepo.listClasses(T);

    await studentRepo.insertStudent(T, { code: "S1", full_name: "Học viên 1" });
    await studentRepo.insertStudent(T, { code: "S2", full_name: "Học viên 2" });
    const [s1, s2] = await studentRepo.listStudents(T);

    await studentRepo.enrollStudent(T, { classId: cls1.id, studentId: s1.id });
    await studentRepo.enrollStudent(T, { classId: cls2.id, studentId: s1.id });
    await studentRepo.enrollStudent(T, { classId: cls1.id, studentId: s2.id });

    const stats = await studentRepo.listStudentLearningStats(T);
    const byId = new Map(stats.map((s) => [s.student_id, s]));

    expect(byId.get(s1.id)).toMatchObject({
      total_hours: 24,
      total_sessions: 6,
      class_count: 2,
      completed_hours: 16,
      completed_sessions: 4,
      completed_class_count: 1,
    });
    expect(byId.get(s2.id)).toMatchObject({
      total_hours: 16,
      total_sessions: 4,
      class_count: 1,
      completed_hours: 16,
      completed_sessions: 4,
      completed_class_count: 1,
    });
  });
});
