import type {
  AttendanceHistoryRecord,
  AttendanceRecord,
  TrainingAttendanceRepository,
} from "@/data/contracts/training-attendance-repository";

interface MockEnrollmentLookup {
  class_id: string;
  tenant_id: string;
}

export interface MockTrainingAttendanceSeed {
  /** Optional enrollment -> class lookup used by listByClass. */
  enrollments?: Record<string, MockEnrollmentLookup>;
}

export function createMockTrainingAttendanceRepository(
  seed: MockTrainingAttendanceSeed = {},
): TrainingAttendanceRepository {
  const attendance: AttendanceRecord[] = [];
  const history: AttendanceHistoryRecord[] = [];
  const enrollmentLookup: Record<string, MockEnrollmentLookup> = { ...(seed.enrollments ?? {}) };

  const now = () => new Date().toISOString();

  return {
    async listByEnrollments(enrollmentIds, sessionNumber) {
      const ids = new Set(enrollmentIds);
      return attendance.filter(
        (a) => ids.has(a.enrollment_id) && a.session_number === sessionNumber,
      );
    },

    async listByClass(tenantId, classId, opts) {
      return attendance.filter((a) => {
        if (a.tenant_id !== tenantId) return false;
        const lookup = enrollmentLookup[a.enrollment_id];
        if (!lookup || lookup.class_id !== classId) return false;
        if (opts?.sessionNumber !== undefined && a.session_number !== opts.sessionNumber)
          return false;
        return true;
      });
    },

    async upsertAttendance(input) {
      const existing = attendance.find(
        (a) => a.enrollment_id === input.enrollment_id && a.session_number === input.session_number,
      );
      if (existing) {
        existing.status = input.status;
        existing.note = input.note;
        existing.session_date = input.session_date;
        existing.updated_at = now();
        return { id: existing.id };
      }
      const row: AttendanceRecord = {
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        enrollment_id: input.enrollment_id,
        session_number: input.session_number,
        session_date: input.session_date,
        status: input.status,
        note: input.note,
        updated_at: now(),
      };
      attendance.push(row);
      return { id: row.id };
    },

    async deleteAttendance(id) {
      const idx = attendance.findIndex((a) => a.id === id);
      if (idx >= 0) attendance.splice(idx, 1);
    },

    async insertHistory(input) {
      history.push({
        id: crypto.randomUUID(),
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
        actor_email: input.actor_email,
        created_at: now(),
      });
    },

    async listHistory(filters) {
      return history
        .filter((h) => {
          if (h.class_id !== filters.classId) return false;
          if (filters.sessionNumber && h.session_number !== filters.sessionNumber) return false;
          if (filters.enrollmentId && h.enrollment_id !== filters.enrollmentId) return false;
          return true;
        })
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, filters.limit ?? 200);
    },
  };
}
