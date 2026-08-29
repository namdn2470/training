import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type {
  TrainingSessionRecord,
  TrainingSessionStatus,
  TrainingSessionUpsertInput,
} from "@/data/contracts";

export type SessionStatus = TrainingSessionStatus;
export type TrainingSession = Omit<TrainingSessionRecord, "class" | "lecturer" | "facility">;
export type TrainingSessionRow = TrainingSessionRecord;

const qk = {
  list: (t: string | null, c: string | null) => ["training", "sessions", t, c] as const,
};

export function useSessions(tenantId: string | null, classId: string | null = null) {
  return useQuery({
    queryKey: qk.list(tenantId, classId),
    enabled: !!tenantId,
    queryFn: async () =>
      (await getRepositories().trainingClass.listSessions(
        tenantId!,
        classId,
      )) as TrainingSessionRow[],
  });
}

export type UpsertSessionInput = {
  id?: string;
  class_id: string;
  lecturer_id?: string | null;
  facility_id?: string | null;
  session_no?: number;
  title: string;
  location?: string | null;
  start_at: string;
  end_at: string;
  status?: SessionStatus;
  notes?: string | null;
};

export function useUpsertSession(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: UpsertSessionInput) => {
      if (!tenantId) throw new Error("Chưa có tenant");
      const payload: TrainingSessionUpsertInput = {
        id: v.id,
        class_id: v.class_id,
        lecturer_id: v.lecturer_id || null,
        facility_id: v.facility_id || null,
        session_no: Number(v.session_no ?? 1),
        title: v.title.trim(),
        location: v.location || null,
        start_at: v.start_at,
        end_at: v.end_at,
        status: (v.status ?? "SCHEDULED") as SessionStatus,
        notes: v.notes || null,
      };
      await getRepositories().trainingClass.upsertSession(tenantId, payload);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["training", "sessions"] }),
  });
}

export function useDeleteSession(_tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingClass.deleteSession(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["training", "sessions"] }),
  });
}
