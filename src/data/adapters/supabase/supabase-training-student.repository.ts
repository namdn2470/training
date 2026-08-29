import { supabaseClient } from "@/data/client/supabase-client";
import type {
  ClassEnrollmentRecord,
  EnrollmentStatus,
  EnrollmentStatusUpdateInput,
  EnrollStudentInput,
  StudentLearningStats,
  TrainingStudentInsertInput,
  TrainingStudentRecord,
  TrainingStudentRepository,
  TrainingStudentUpdateInput,
} from "@/data/contracts/training-student-repository";

const STUDENT_COLUMNS =
  "id,tenant_id,code,full_name,email,phone,citizen_id,job_title,status,facility_id";
const ENROLLMENT_COLUMNS = `id, tenant_id, class_id, student_id, status, enrolled_at, withdrew_at, note,
          training_students!inner ( code, full_name, email, phone, job_title )`;

function studentUpdateRow(patch: TrainingStudentUpdateInput): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.code !== undefined) row.code = patch.code;
  if (patch.full_name !== undefined) row.full_name = patch.full_name;
  if (patch.email !== undefined) row.email = patch.email ?? null;
  if (patch.phone !== undefined) row.phone = patch.phone ?? null;
  if (patch.citizen_id !== undefined) row.citizen_id = patch.citizen_id ?? null;
  if (patch.job_title !== undefined) row.job_title = patch.job_title ?? null;
  if (patch.status !== undefined) row.status = patch.status;
  return row;
}

function mapEnrollment(r: Record<string, unknown>): ClassEnrollmentRecord {
  return {
    id: r.id as string,
    tenant_id: r.tenant_id as string,
    class_id: r.class_id as string,
    student_id: r.student_id as string,
    status: r.status as EnrollmentStatus,
    enrolled_at: r.enrolled_at as string,
    withdrew_at: r.withdrew_at as string | null,
    note: r.note as string | null,
    student: r.training_students as ClassEnrollmentRecord["student"],
  };
}

export function createSupabaseTrainingStudentRepository(): TrainingStudentRepository {
  return {
    // ---------- Students ----------
    async listStudents(tenantId) {
      const { data, error } = await supabaseClient
        .from("training_students")
        .select(STUDENT_COLUMNS)
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TrainingStudentRecord[];
    },
    async getStudentById(id) {
      const { data, error } = await supabaseClient
        .from("training_students")
        .select(STUDENT_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as TrainingStudentRecord | null) ?? null;
    },
    async insertStudent(tenantId, v: TrainingStudentInsertInput) {
      const { error } = await supabaseClient.from("training_students").insert({
        tenant_id: tenantId,
        code: v.code,
        full_name: v.full_name,
        email: v.email ?? null,
        phone: v.phone ?? null,
        citizen_id: v.citizen_id ?? null,
        job_title: v.job_title ?? null,
        status: v.status ?? "ACTIVE",
      });
      if (error) throw error;
    },
    async updateStudent(id, patch) {
      const row = studentUpdateRow(patch);
      if (Object.keys(row).length === 0) return;
      const { error } = await supabaseClient
        .from("training_students")
        .update(row as never)
        .eq("id", id);
      if (error) throw error;
    },
    async deleteStudent(id) {
      const { error } = await supabaseClient.from("training_students").delete().eq("id", id);
      if (error) throw error;
    },

    // ---------- Enrollments ----------
    async listEnrollments(tenantId, classId) {
      const { data, error } = await supabaseClient
        .from("training_enrollments")
        .select(ENROLLMENT_COLUMNS)
        .eq("tenant_id", tenantId)
        .eq("class_id", classId)
        .order("enrolled_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => mapEnrollment(r));
    },
    async getEnrollmentById(id) {
      const { data, error } = await supabaseClient
        .from("training_enrollments")
        .select(ENROLLMENT_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data ? mapEnrollment(data as Record<string, unknown>) : null;
    },
    async enrollStudent(tenantId, input: EnrollStudentInput) {
      const { error } = await supabaseClient.from("training_enrollments").insert({
        tenant_id: tenantId,
        class_id: input.classId,
        student_id: input.studentId,
        status: "ENROLLED",
        note: input.note ?? null,
      });
      if (error) throw error;
    },
    async enrollStudentsBulk(tenantId, classId, studentIds) {
      if (studentIds.length === 0) return;
      const rows = studentIds.map((studentId) => ({
        tenant_id: tenantId,
        class_id: classId,
        student_id: studentId,
        status: "ENROLLED" as EnrollmentStatus,
      }));
      const { error } = await supabaseClient.from("training_enrollments").insert(rows);
      if (error) throw error;
    },
    async updateEnrollmentStatus(id, input: EnrollmentStatusUpdateInput) {
      const payload: Record<string, unknown> = {
        status: input.status,
        withdrew_at: input.withdrewAt,
      };
      if (input.note !== undefined) payload.note = input.note ?? null;
      const { error } = await supabaseClient
        .from("training_enrollments")
        .update(payload as never)
        .eq("id", id);
      if (error) throw error;
    },
    async deleteEnrollment(id) {
      const { error } = await supabaseClient.from("training_enrollments").delete().eq("id", id);
      if (error) throw error;
    },

    async listStudentLearningStats(tenantId): Promise<StudentLearningStats[]> {
      const { data, error } = await supabaseClient
        .from("training_enrollments")
        .select(
          `student_id,
          training_classes!inner ( total_sessions, total_hours, status )`,
        )
        .eq("tenant_id", tenantId);
      if (error) throw error;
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
      for (const r of (data ?? []) as Record<string, unknown>[]) {
        const sid = r.student_id as string;
        const cls = r.training_classes as {
          total_sessions: number;
          total_hours: number;
          status: string;
        } | null;
        const sessions = Number(cls?.total_sessions ?? 0);
        const hours = Number(cls?.total_hours ?? 0);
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
        if (cls?.status === "COMPLETED") {
          entry.completed_sessions += sessions;
          entry.completed_hours += hours;
          entry.completed_class_count += 1;
        }
        agg.set(sid, entry);
      }
      return Array.from(agg.values());
    },
  };
}
