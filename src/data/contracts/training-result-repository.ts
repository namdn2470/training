/**
 * Repository contract for the Training results bounded context:
 * training_results + training_results_history. Cross-reads for
 * attendance aggregation are delegated to TrainingAttendanceRepository.
 */

/** Mirrors DB enum `training_result_grade` (PASS, not POOR). */
export type ResultGrade = "EXCELLENT" | "GOOD" | "AVERAGE" | "PASS" | "FAIL";

export function normalizeResultGrade(value: string | null | undefined): ResultGrade | null {
  if (!value) return null;
  if (value === "POOR") return "PASS";
  if (
    value === "EXCELLENT" ||
    value === "GOOD" ||
    value === "AVERAGE" ||
    value === "PASS" ||
    value === "FAIL"
  ) {
    return value;
  }
  return null;
}

export interface ResultRecord {
  id: string;
  tenant_id: string;
  enrollment_id: string;
  score: number | null;
  grade: ResultGrade | null;
  passed: boolean;
  attendance_rate: number | null;
  note: string | null;
  finalized_at: string | null;
}

export interface ResultWithEnrollment extends ResultRecord {
  student_code: string;
  student_name: string;
  class_code: string;
  class_name: string;
}

export interface ResultUpsertInput {
  tenant_id: string;
  enrollment_id: string;
  score: number | null;
  grade: ResultGrade | null;
  attendance_rate: number | null;
  passed: boolean;
  note: string | null;
  finalized_at: string | null;
}

export type ResultHistoryAction = "created" | "updated" | "deleted" | "finalized" | "unfinalized";

export interface ResultHistoryInsertInput {
  tenant_id: string;
  result_id: string | null;
  enrollment_id: string;
  class_id: string;
  student_id: string;
  action: ResultHistoryAction;
  previous_score: number | null;
  new_score: number | null;
  previous_grade: ResultGrade | null;
  new_grade: ResultGrade | null;
  previous_attendance_rate: number | null;
  new_attendance_rate: number | null;
  previous_passed: boolean | null;
  new_passed: boolean | null;
  previous_finalized_at: string | null;
  new_finalized_at: string | null;
  previous_note: string | null;
  new_note: string | null;
  actor_id: string | null;
  actor_email: string | null;
}

export interface ResultHistoryRecord {
  id: string;
  result_id: string | null;
  enrollment_id: string;
  class_id: string;
  student_id: string;
  action: ResultHistoryAction;
  previous_score: number | null;
  new_score: number | null;
  previous_grade: ResultGrade | null;
  new_grade: ResultGrade | null;
  previous_attendance_rate: number | null;
  new_attendance_rate: number | null;
  previous_passed: boolean | null;
  new_passed: boolean | null;
  previous_finalized_at: string | null;
  new_finalized_at: string | null;
  previous_note: string | null;
  new_note: string | null;
  actor_email: string | null;
  created_at: string;
}

export interface ResultHistoryFilters {
  classId: string;
  enrollmentId?: string | null;
  limit?: number;
}

export interface TrainingResultRepository {
  /** List all results for a tenant with joined student/class labels (results overview). */
  listByTenant(tenantId: string): Promise<readonly ResultWithEnrollment[]>;

  /** List results for a set of enrollments (class results view). */
  listByEnrollments(enrollmentIds: readonly string[]): Promise<readonly ResultRecord[]>;

  insertResult(input: ResultUpsertInput): Promise<{ id: string }>;
  updateResult(id: string, input: ResultUpsertInput): Promise<void>;
  deleteResult(id: string): Promise<void>;

  insertHistory(input: ResultHistoryInsertInput): Promise<void>;
  listHistory(filters: ResultHistoryFilters): Promise<readonly ResultHistoryRecord[]>;
}
