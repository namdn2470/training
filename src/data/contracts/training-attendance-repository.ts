/**
 * Repository contract for the Training attendance bounded context:
 * training_attendance + training_attendance_history. Cross-reads for classes
 * and enrollments are delegated to TrainingClassRepository and
 * TrainingStudentRepository respectively.
 */

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

export interface AttendanceRecord {
  id: string;
  tenant_id: string;
  enrollment_id: string;
  session_number: number;
  session_date: string | null;
  status: AttendanceStatus;
  note: string | null;
  updated_at: string;
}

export interface AttendanceHistoryRecord {
  id: string;
  attendance_id: string | null;
  enrollment_id: string;
  class_id: string;
  student_id: string;
  session_number: number;
  session_date: string | null;
  action: "created" | "updated" | "deleted";
  previous_status: AttendanceStatus | null;
  new_status: AttendanceStatus | null;
  previous_note: string | null;
  new_note: string | null;
  actor_email: string | null;
  created_at: string;
}

export interface AttendanceUpsertInput {
  tenant_id: string;
  enrollment_id: string;
  session_number: number;
  session_date: string | null;
  status: AttendanceStatus;
  note: string | null;
}

export interface AttendanceHistoryInsertInput {
  tenant_id: string;
  attendance_id: string | null;
  enrollment_id: string;
  class_id: string;
  student_id: string;
  session_number: number;
  session_date: string | null;
  action: "created" | "updated" | "deleted";
  previous_status: AttendanceStatus | null;
  new_status: AttendanceStatus | null;
  previous_note: string | null;
  new_note: string | null;
  actor_id: string | null;
  actor_email: string;
}

export interface AttendanceHistoryFilters {
  classId: string;
  sessionNumber?: number | null;
  enrollmentId?: string | null;
  limit?: number;
}

export interface AttendanceByClassOptions {
  sessionNumber?: number;
}

export interface TrainingAttendanceRepository {
  /** Fetch attendance rows for a set of enrollments in a specific session (roster view). */
  listByEnrollments(
    enrollmentIds: readonly string[],
    sessionNumber: number,
  ): Promise<readonly AttendanceRecord[]>;

  /** Fetch attendance rows for aggregate views (used by results/reports domains). */
  listByClass(
    tenantId: string,
    classId: string,
    opts?: AttendanceByClassOptions,
  ): Promise<readonly AttendanceRecord[]>;

  upsertAttendance(input: AttendanceUpsertInput): Promise<{ id: string }>;
  deleteAttendance(id: string): Promise<void>;

  insertHistory(input: AttendanceHistoryInsertInput): Promise<void>;
  listHistory(filters: AttendanceHistoryFilters): Promise<readonly AttendanceHistoryRecord[]>;
}
