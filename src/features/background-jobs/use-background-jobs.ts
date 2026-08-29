import { useQuery } from "@tanstack/react-query";
import { backgroundJobQueryKeys } from "@/data/query-keys/background-job-query-keys";
import { useAuth } from "@/features/auth/use-auth";
import { useAnyPermission } from "@/features/authorization/use-permission";
import { PERMISSIONS } from "@/features/authorization/permissions";
import { getBackgroundJobService } from "./background-job-service-singleton";
import type { BackgroundJobQuery, BackgroundScheduleQuery } from "@/application/dto/background-job";
import { normalizeBackgroundJobQuery } from "@/application/dto/background-job";
import type { EntityId } from "@/domain/common/ids";

// Gate: AUDIT_LOGS_VIEW proxies for background.job.read in the client-side permission map;
// server-side RPCs enforce the fine-grained background.* permissions.
function useCanRead(): boolean {
  return useAnyPermission([PERMISSIONS.AUDIT_LOGS_VIEW]);
}

export function useBackgroundJobs(query: BackgroundJobQuery) {
  const { user } = useAuth();
  const canRead = useCanRead();
  const q = normalizeBackgroundJobQuery(query);
  return useQuery({
    queryKey: backgroundJobQueryKeys.list(q),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().listJobs(q);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useBackgroundJob(id: EntityId | null | undefined) {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.job(id ?? ""),
    enabled: !!user?.id && canRead && !!id,
    queryFn: async () => {
      if (!id) return null;
      const r = await getBackgroundJobService().getJob(id);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useBackgroundJobAttempts(jobId: EntityId | null | undefined) {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.attempts(jobId ?? ""),
    enabled: !!user?.id && canRead && !!jobId,
    queryFn: async () => {
      if (!jobId) return [];
      const r = await getBackgroundJobService().listAttempts(jobId);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useBackgroundDeadLetters(limit = 50) {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.deadLetters(limit),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().listDeadLetters(limit);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 30_000,
  });
}

export function useBackgroundJobStatistics(tenantId?: EntityId | null) {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.statistics(tenantId ?? ""),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().getStatistics(tenantId);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 30_000,
  });
}

export function useBackgroundSchedules(query: BackgroundScheduleQuery = {}) {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.schedules(query),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().listSchedules(query);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 60_000,
  });
}

export function useBackgroundScheduleFirings(scheduleId: EntityId | null | undefined, limit = 50) {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.scheduleFirings(scheduleId ?? "", limit),
    enabled: !!user?.id && canRead && !!scheduleId,
    queryFn: async () => {
      if (!scheduleId) return [];
      const r = await getBackgroundJobService().listScheduleFirings(scheduleId, limit);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 30_000,
  });
}

export function useBackgroundWorkers() {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.workers(),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().listWorkers();
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useBackgroundWorkerHealth() {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.workerHealth(),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().getWorkerHealth();
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useBackgroundRuntimeHealth() {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.runtimeHealth(),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().getRuntimeHealth();
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 15_000,
  });
}

export function useBackgroundJobRegistry() {
  const { user } = useAuth();
  const canRead = useCanRead();
  return useQuery({
    queryKey: backgroundJobQueryKeys.registry(),
    enabled: !!user?.id && canRead,
    queryFn: async () => {
      const r = await getBackgroundJobService().listRegistry();
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 5 * 60_000,
  });
}
