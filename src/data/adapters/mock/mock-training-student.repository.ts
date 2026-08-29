import type {
  ClassEnrollmentRecord,
  EnrollStudentInput,
  StudentLearningStats,
  TrainingStudentRecord,
  TrainingStudentRepository,
  TrainingStudentUpdateInput,
} from "@/data/contracts/training-student-repository";
import type { TrainingClassRecord } from "@/data/contracts/training-class-repository";

type StoredEnrollment = Omit<ClassEnrollmentRecord, "student">;

export function createMockTrainingStudentRepository(
  getClasses?: () => readonly TrainingClassRecord[],
): TrainingStudentRepository {
  const students: TrainingStudentRecord[] = [];
  const enrollments: StoredEnrollment[] = [];
  const now = () => new Date().toISOString();

  const hydrate = (row: StoredEnrollment): ClassEnrollmentRecord => {
    const student = students.find((s) => s.id === row.student_id);
    return {
      ...row,
      student: {
        code: student?.code ?? "",
        full_name: student?.full_name ?? "",
        email: student?.email ?? null,
        phone: student?.phone ?? null,
        job_title: student?.job_title ?? null,
      },
    };
  };

  const enroll = (tenantId: string, input: EnrollStudentInput) => {
    enrollments.push({
      id: crypto.randomUUID(),
      tenant_id: tenantId,
      class_id: input.classId,
      student_id: input.studentId,
      status: "ENROLLED",
      enrolled_at: now(),
      withdrew_at: null,
      note: input.note ?? null,
    });
  };

  return {
    async listStudents(t) {
      return students.filter((s) => s.tenant_id === t);
    },
    async getStudentById(id) {
      return students.find((s) => s.id === id) ?? null;
    },
    async insertStudent(t, v) {
      students.push({
        id: crypto.randomUUID(),
        tenant_id: t,
        code: v.code,
        full_name: v.full_name,
        email: v.email ?? null,
        phone: v.phone ?? null,
        citizen_id: v.citizen_id ?? null,
        job_title: v.job_title ?? null,
        status: v.status ?? "ACTIVE",
        facility_id: null,
      });
    },
    async updateStudent(id, patch: TrainingStudentUpdateInput) {
      const i = students.findIndex((s) => s.id === id);
      if (i < 0) return;
      const row = students[i];
      students[i] = {
        ...row,
        ...(patch.code !== undefined ? { code: patch.code } : {}),
        ...(patch.full_name !== undefined ? { full_name: patch.full_name } : {}),
        ...(patch.email !== undefined ? { email: patch.email ?? null } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone ?? null } : {}),
        ...(patch.citizen_id !== undefined ? { citizen_id: patch.citizen_id ?? null } : {}),
        ...(patch.job_title !== undefined ? { job_title: patch.job_title ?? null } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
      };
    },
    async deleteStudent(id) {
      const i = students.findIndex((s) => s.id === id);
      if (i >= 0) students.splice(i, 1);
    },

    async listEnrollments(t, classId) {
      return enrollments.filter((e) => e.tenant_id === t && e.class_id === classId).map(hydrate);
    },
    async getEnrollmentById(id) {
      const row = enrollments.find((e) => e.id === id);
      return row ? hydrate(row) : null;
    },
    async enrollStudent(t, input) {
      enroll(t, input);
    },
    async enrollStudentsBulk(t, classId, studentIds) {
      for (const studentId of studentIds) enroll(t, { classId, studentId });
    },
    async updateEnrollmentStatus(id, input) {
      const i = enrollments.findIndex((e) => e.id === id);
      if (i >= 0) {
        enrollments[i] = {
          ...enrollments[i],
          status: input.status,
          withdrew_at: input.withdrewAt,
          note: input.note !== undefined ? (input.note ?? null) : enrollments[i].note,
        };
      }
    },
    async deleteEnrollment(id) {
      const i = enrollments.findIndex((e) => e.id === id);
      if (i >= 0) enrollments.splice(i, 1);
    },

    async listStudentLearningStats(t) {
      const classes = getClasses?.() ?? [];
      const agg = new Map<
        string,
        {
          student_id: string;
          total_sessions: number;
          total_hours: number;
          completed_sessions: number;
          completed_hours: number;
          class_count: number;
          completed_class_count: number;
        }
      >();
      for (const e of enrollments) {
        if (e.tenant_id !== t) continue;
        const cls = classes.find((c) => c.id === e.class_id);
        if (!cls || cls.tenant_id !== t) continue;
        const sid = e.student_id;
        const sessions = Number(cls.total_sessions ?? 0);
        const hours = Number(cls.total_hours ?? 0);
        const entry = agg.get(sid) ?? {
          student_id: sid,
          total_sessions: 0,
          total_hours: 0,
          completed_sessions: 0,
          completed_hours: 0,
          class_count: 0,
          completed_class_count: 0,
        };
        entry.total_sessions += sessions;
        entry.total_hours += hours;
        entry.class_count += 1;
        if (cls.status === "COMPLETED") {
          entry.completed_sessions += sessions;
          entry.completed_hours += hours;
          entry.completed_class_count += 1;
        }
        agg.set(sid, entry);
      }
      return Array.from(agg.values()) as StudentLearningStats[];
    },
  };
}
