import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

export type TrainingClassRow = {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  total_sessions: number;
  status: string;
};

export type RosterRow = {
  enrollment_id: string;
  student_id: string;
  student_code: string;
  student_name: string;
  student_unit: string | null;
  attendance_id: string | null;
  status: AttendanceStatus | null;
  note: string | null;
  updated_at: string | null;
};

export type AttendanceHistoryRow = {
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
};

const qk = {
  classes: (tenantId: string | null) => ["training", "attendance", "classes", tenantId] as const,
  roster: (classId: string | null, session: number) =>
    ["training", "attendance", "roster", classId, session] as const,
  history: (classId: string | null, session: number | null, enrollmentId: string | null) =>
    ["training", "attendance", "history", classId, session, enrollmentId] as const,
};

export function useTrainingClasses(tenantId: string | null) {
  return useQuery({
    queryKey: qk.classes(tenantId),
    enabled: !!tenantId,
    queryFn: async (): Promise<TrainingClassRow[]> => {
      const rows = await getRepositories().trainingClass.listClasses(tenantId!);
      return rows.map((r) => ({
        id: r.id,
        tenant_id: r.tenant_id,
        code: r.code,
        name: r.name,
        start_date: r.start_date,
        end_date: r.end_date,
        total_sessions: r.total_sessions,
        status: r.status,
      }));
    },
  });
}

export function useAttendanceRoster(
  tenantId: string | null,
  classId: string | null,
  sessionNumber: number,
) {
  return useQuery({
    queryKey: qk.roster(classId, sessionNumber),
    enabled: !!tenantId && !!classId && sessionNumber >= 1,
    queryFn: async (): Promise<RosterRow[]> => {
      const repos = getRepositories();
      const enrolls = (await repos.trainingStudent.listEnrollments(tenantId!, classId!)).filter(
        (e) => e.status !== "WITHDRAWN",
      );
      const enrollIds = enrolls.map((e) => e.id);
      const atts = await repos.trainingAttendance.listByEnrollments(enrollIds, sessionNumber);
      const attMap = new Map(atts.map((a) => [a.enrollment_id, a]));

      return enrolls.map<RosterRow>((e) => {
        const att = attMap.get(e.id);
        return {
          enrollment_id: e.id,
          student_id: e.student_id,
          student_code: e.student.code,
          student_name: e.student.full_name,
          student_unit: e.student.job_title,
          attendance_id: att?.id ?? null,
          status: att?.status ?? null,
          note: att?.note ?? null,
          updated_at: att?.updated_at ?? null,
        };
      });
    },
  });
}

export function useSaveAttendance(
  tenantId: string | null,
  classId: string | null,
  sessionNumber: number,
  actor: { id: string | null; email: string },
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      sessionDate: string | null;
      rows: Array<{
        enrollment_id: string;
        student_id: string;
        status: AttendanceStatus;
        note: string | null;
        previous_attendance_id: string | null;
        previous_status: AttendanceStatus | null;
        previous_note: string | null;
      }>;
    }) => {
      if (!tenantId || !classId) throw new Error("no_context");
      const repo = getRepositories().trainingAttendance;

      for (const r of input.rows) {
        const changed =
          !r.previous_attendance_id ||
          r.previous_status !== r.status ||
          (r.previous_note ?? null) !== (r.note ?? null);
        if (!changed) continue;

        const { id } = await repo.upsertAttendance({
          tenant_id: tenantId,
          enrollment_id: r.enrollment_id,
          session_number: sessionNumber,
          session_date: input.sessionDate,
          status: r.status,
          note: r.note,
        });

        await repo.insertHistory({
          tenant_id: tenantId,
          attendance_id: id,
          enrollment_id: r.enrollment_id,
          class_id: classId,
          student_id: r.student_id,
          session_number: sessionNumber,
          session_date: input.sessionDate,
          action: r.previous_attendance_id ? "updated" : "created",
          previous_status: r.previous_status,
          new_status: r.status,
          previous_note: r.previous_note,
          new_note: r.note,
          actor_id: actor.id,
          actor_email: actor.email,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["training", "attendance"] });
    },
  });
}

export function useDeleteAttendance(
  tenantId: string | null,
  classId: string | null,
  sessionNumber: number,
  actor: { id: string | null; email: string },
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: RosterRow) => {
      if (!tenantId || !classId || !row.attendance_id) return;
      const repo = getRepositories().trainingAttendance;
      await repo.deleteAttendance(row.attendance_id);
      await repo.insertHistory({
        tenant_id: tenantId,
        attendance_id: null,
        enrollment_id: row.enrollment_id,
        class_id: classId,
        student_id: row.student_id,
        session_number: sessionNumber,
        session_date: null,
        action: "deleted",
        previous_status: row.status,
        new_status: null,
        previous_note: row.note,
        new_note: null,
        actor_id: actor.id,
        actor_email: actor.email,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["training", "attendance"] });
    },
  });
}

export function useAttendanceHistory(params: {
  classId: string | null;
  sessionNumber: number | null;
  enrollmentId: string | null;
}) {
  return useQuery({
    queryKey: qk.history(params.classId, params.sessionNumber, params.enrollmentId),
    enabled: !!params.classId,
    queryFn: async (): Promise<AttendanceHistoryRow[]> => {
      const rows = await getRepositories().trainingAttendance.listHistory({
        classId: params.classId!,
        sessionNumber: params.sessionNumber,
        enrollmentId: params.enrollmentId,
      });
      return rows as AttendanceHistoryRow[];
    },
  });
}
