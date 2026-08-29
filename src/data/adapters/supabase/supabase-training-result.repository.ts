import { supabaseClient } from "@/data/client/supabase-client";
import type {
  ResultHistoryFilters,
  ResultHistoryInsertInput,
  ResultHistoryRecord,
  ResultRecord,
  ResultUpsertInput,
  ResultWithEnrollment,
  TrainingResultRepository,
} from "@/data/contracts/training-result-repository";
import { normalizeResultGrade } from "@/data/contracts/training-result-repository";

function isUniqueViolation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "23505" || /duplicate key/i.test(error.message ?? "");
}

function resultPatch(input: ResultUpsertInput) {
  return {
    score: input.score,
    grade: normalizeResultGrade(input.grade),
    passed: input.passed,
    attendance_rate: input.attendance_rate,
    note: input.note,
    finalized_at: input.finalized_at,
  };
}

export function createSupabaseTrainingResultRepository(): TrainingResultRepository {
  return {
    async listByTenant(tenantId) {
      const { data, error } = await supabaseClient
        .from("training_results")
        .select(
          `
          id, tenant_id, enrollment_id, score, grade, passed, attendance_rate, note, finalized_at,
          training_enrollments!inner (
            training_students!inner ( code, full_name ),
            training_classes!inner ( code, name )
          )
        `,
        )
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => {
        const e = r.training_enrollments as {
          training_students: { code: string; full_name: string };
          training_classes: { code: string; name: string };
        };
        return {
          id: r.id as string,
          tenant_id: r.tenant_id as string,
          enrollment_id: r.enrollment_id as string,
          score: r.score as number | null,
          grade: r.grade as ResultWithEnrollment["grade"],
          passed: r.passed as boolean,
          attendance_rate: r.attendance_rate as number | null,
          note: (r.note as string | null) ?? null,
          finalized_at: r.finalized_at as string | null,
          student_code: e.training_students.code,
          student_name: e.training_students.full_name,
          class_code: e.training_classes.code,
          class_name: e.training_classes.name,
        } satisfies ResultWithEnrollment;
      });
    },

    async listByEnrollments(enrollmentIds) {
      if (enrollmentIds.length === 0) return [];
      const { data, error } = await supabaseClient
        .from("training_results")
        .select(
          "id, tenant_id, enrollment_id, score, grade, passed, attendance_rate, note, finalized_at",
        )
        .in("enrollment_id", enrollmentIds as string[]);
      if (error) throw error;
      return (data ?? []) as unknown as ResultRecord[];
    },

    async insertResult(input) {
      const patch = resultPatch(input);
      const { data: existing, error: findErr } = await supabaseClient
        .from("training_results")
        .select("id")
        .eq("enrollment_id", input.enrollment_id)
        .maybeSingle();
      if (findErr) throw findErr;
      if (existing?.id) {
        const { error } = await supabaseClient
          .from("training_results")
          .update(patch as never)
          .eq("id", existing.id);
        if (error) throw error;
        return { id: existing.id as string };
      }

      const { data, error } = await supabaseClient
        .from("training_results")
        .insert({
          tenant_id: input.tenant_id,
          enrollment_id: input.enrollment_id,
          ...patch,
        } as never)
        .select("id")
        .single();

      if (isUniqueViolation(error)) {
        const { data: again, error: againErr } = await supabaseClient
          .from("training_results")
          .select("id")
          .eq("enrollment_id", input.enrollment_id)
          .maybeSingle();
        if (againErr) throw againErr;
        if (again?.id) {
          const { error: updErr } = await supabaseClient
            .from("training_results")
            .update(patch as never)
            .eq("id", again.id);
          if (updErr) throw updErr;
          return { id: again.id as string };
        }
      }
      if (error) throw error;
      return { id: (data as { id: string }).id };
    },

    async updateResult(id, input) {
      const { error } = await supabaseClient
        .from("training_results")
        .update(resultPatch(input) as never)
        .eq("id", id);
      if (error) throw error;
    },

    async deleteResult(id) {
      const { error } = await supabaseClient.from("training_results").delete().eq("id", id);
      if (error) throw error;
    },

    async insertHistory(input: ResultHistoryInsertInput) {
      const { error } = await supabaseClient
        .from("training_results_history")
        .insert(input as never);
      if (error) throw error;
    },

    async listHistory(filters: ResultHistoryFilters) {
      let q = supabaseClient
        .from("training_results_history")
        .select("*")
        .eq("class_id", filters.classId)
        .order("created_at", { ascending: false })
        .limit(filters.limit ?? 200);
      if (filters.enrollmentId) q = q.eq("enrollment_id", filters.enrollmentId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as ResultHistoryRecord[];
    },
  };
}
