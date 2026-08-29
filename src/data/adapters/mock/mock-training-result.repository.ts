import type {
  ResultHistoryRecord,
  ResultRecord,
  ResultWithEnrollment,
  TrainingResultRepository,
} from "@/data/contracts/training-result-repository";

interface MockEnrollmentLabels {
  tenant_id: string;
  student_code: string;
  student_name: string;
  class_code: string;
  class_name: string;
}

export interface MockTrainingResultSeed {
  /** Optional enrollment -> labels used by listByTenant join. */
  enrollments?: Record<string, MockEnrollmentLabels>;
  results?: ResultRecord[];
  history?: ResultHistoryRecord[];
}

export function createMockTrainingResultRepository(
  seed: MockTrainingResultSeed = {},
): TrainingResultRepository {
  const results: ResultRecord[] = [...(seed.results ?? [])];
  const history: ResultHistoryRecord[] = [...(seed.history ?? [])];
  const labels = { ...(seed.enrollments ?? {}) };

  const now = () => new Date().toISOString();

  return {
    async listByTenant(tenantId) {
      return results
        .filter((r) => r.tenant_id === tenantId)
        .map<ResultWithEnrollment>((r) => {
          const lbl = labels[r.enrollment_id];
          return {
            ...r,
            student_code: lbl?.student_code ?? "",
            student_name: lbl?.student_name ?? "",
            class_code: lbl?.class_code ?? "",
            class_name: lbl?.class_name ?? "",
          };
        });
    },

    async listByEnrollments(enrollmentIds) {
      const set = new Set(enrollmentIds);
      return results.filter((r) => set.has(r.enrollment_id));
    },

    async insertResult(input) {
      const existing = results.find((r) => r.enrollment_id === input.enrollment_id);
      if (existing) {
        existing.score = input.score;
        existing.grade = input.grade;
        existing.passed = input.passed;
        existing.attendance_rate = input.attendance_rate;
        existing.note = input.note;
        existing.finalized_at = input.finalized_at;
        return { id: existing.id };
      }
      const row: ResultRecord = {
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        enrollment_id: input.enrollment_id,
        score: input.score,
        grade: input.grade,
        passed: input.passed,
        attendance_rate: input.attendance_rate,
        note: input.note,
        finalized_at: input.finalized_at,
      };
      results.push(row);
      return { id: row.id };
    },

    async updateResult(id, input) {
      const r = results.find((x) => x.id === id);
      if (!r) return;
      r.score = input.score;
      r.grade = input.grade;
      r.passed = input.passed;
      r.attendance_rate = input.attendance_rate;
      r.note = input.note;
      r.finalized_at = input.finalized_at;
    },

    async deleteResult(id) {
      const idx = results.findIndex((r) => r.id === id);
      if (idx >= 0) results.splice(idx, 1);
    },

    async insertHistory(input) {
      history.push({
        id: crypto.randomUUID(),
        result_id: input.result_id,
        enrollment_id: input.enrollment_id,
        class_id: input.class_id,
        student_id: input.student_id,
        action: input.action,
        previous_score: input.previous_score,
        new_score: input.new_score,
        previous_grade: input.previous_grade,
        new_grade: input.new_grade,
        previous_attendance_rate: input.previous_attendance_rate,
        new_attendance_rate: input.new_attendance_rate,
        previous_passed: input.previous_passed,
        new_passed: input.new_passed,
        previous_finalized_at: input.previous_finalized_at,
        new_finalized_at: input.new_finalized_at,
        previous_note: input.previous_note,
        new_note: input.new_note,
        actor_email: input.actor_email,
        created_at: now(),
      });
    },

    async listHistory(filters) {
      return history
        .filter((h) => {
          if (h.class_id !== filters.classId) return false;
          if (filters.enrollmentId && h.enrollment_id !== filters.enrollmentId) return false;
          return true;
        })
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, filters.limit ?? 200);
    },
  };
}
