import { supabaseClient } from "@/data/client/supabase-client";
import type {
  AttendanceHistoryRecord,
  AttendanceRecord,
  TrainingAttendanceRepository,
} from "@/data/contracts/training-attendance-repository";

export function createSupabaseTrainingAttendanceRepository(): TrainingAttendanceRepository {
  return {
    async listByEnrollments(enrollmentIds, sessionNumber) {
      if (enrollmentIds.length === 0) return [];
      const { data, error } = await supabaseClient
        .from("training_attendance")
        .select("id,tenant_id,enrollment_id,session_number,session_date,status,note,updated_at")
        .in("enrollment_id", enrollmentIds as string[])
        .eq("session_number", sessionNumber);
      if (error) throw error;
      return (data ?? []) as AttendanceRecord[];
    },

    async listByClass(tenantId, classId, opts) {
      // Join via enrollment -> class filter.
      let q = supabaseClient
        .from("training_attendance")
        .select(
          "id,tenant_id,enrollment_id,session_number,session_date,status,note,updated_at,training_enrollments!inner(class_id)",
        )
        .eq("tenant_id", tenantId)
        .eq("training_enrollments.class_id", classId);
      if (opts?.sessionNumber !== undefined) q = q.eq("session_number", opts.sessionNumber);
      const { data, error } = await q;
      if (error) throw error;
      return ((data ?? []) as unknown as AttendanceRecord[]).map((r) => ({
        id: r.id,
        tenant_id: r.tenant_id,
        enrollment_id: r.enrollment_id,
        session_number: r.session_number,
        session_date: r.session_date,
        status: r.status,
        note: r.note,
        updated_at: r.updated_at,
      }));
    },

    async upsertAttendance(input) {
      const { data, error } = await supabaseClient
        .from("training_attendance")
        .upsert(
          {
            tenant_id: input.tenant_id,
            enrollment_id: input.enrollment_id,
            session_number: input.session_number,
            session_date: input.session_date,
            status: input.status,
            note: input.note,
          },
          { onConflict: "enrollment_id,session_number" },
        )
        .select("id")
        .single();
      if (error) throw error;
      return { id: (data as { id: string }).id };
    },

    async deleteAttendance(id) {
      const { error } = await supabaseClient.from("training_attendance").delete().eq("id", id);
      if (error) throw error;
    },

    async insertHistory(input) {
      const { error } = await supabaseClient.from("training_attendance_history").insert({
        tenant_id: input.tenant_id,
        attendance_id: input.attendance_id,
        enrollment_id: input.enrollment_id,
        class_id: input.class_id,
        student_id: input.student_id,
        session_number: input.session_number,
        session_date: input.session_date,
        action: input.action,
        previous_status: input.previous_status,
        new_status: input.new_status,
        previous_note: input.previous_note,
        new_note: input.new_note,
        actor_id: input.actor_id,
        actor_email: input.actor_email,
      });
      if (error) throw error;
    },

    async listHistory(filters) {
      let q = supabaseClient
        .from("training_attendance_history")
        .select("*")
        .eq("class_id", filters.classId)
        .order("created_at", { ascending: false })
        .limit(filters.limit ?? 200);
      if (filters.sessionNumber) q = q.eq("session_number", filters.sessionNumber);
      if (filters.enrollmentId) q = q.eq("enrollment_id", filters.enrollmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as AttendanceHistoryRecord[];
    },
  };
}
