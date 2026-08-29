import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type {
  ReferralActivityRecord,
  ReferralActivityHistoryRecord,
  ReferralPlanGoalRecord,
  ReferralPlanRecord,
  ReferralProgressOverrideRecord,
  ReferralProgressOverrideInput,
  ReferralRecommendationRecord,
  ReferralStatusHistoryRecord,
  ReferralUnitRecord,
  ReferralEntityType,
  UnitLevel,
  UnitStatus,
  PlanStatus,
  PlanGoalStatus,
  ActivityStatus,
  ActivityType,
  RecStatus,
  RecPriority,
} from "@/data/contracts/referral-repository";

export type ReferralProgressOverride = ReferralProgressOverrideRecord;

export type {
  UnitLevel,
  UnitStatus,
  PlanStatus,
  PlanGoalStatus,
  ActivityStatus,
  ActivityType,
  RecStatus,
  RecPriority,
};

// Backward-compatible aliases for existing consumers
export type ReferralUnit = ReferralUnitRecord;
export type ReferralPlan = ReferralPlanRecord;
export type ReferralActivity = ReferralActivityRecord;
export type ReferralRecommendation = ReferralRecommendationRecord;
export type ReferralPlanGoal = ReferralPlanGoalRecord;
export type StatusHistoryRow = ReferralStatusHistoryRecord;

const qk = {
  units: (t: string | null) => ["referral", "units", t] as const,
  plans: (t: string | null) => ["referral", "plans", t] as const,
  plan: (t: string | null, id: string) => ["referral", "plan", t, id] as const,
  goals: (t: string | null, planId: string) => ["referral", "goals", t, planId] as const,
  activities: (t: string | null) => ["referral", "activities", t] as const,
  activitiesByPlan: (t: string | null, planId: string) =>
    ["referral", "activities", t, planId] as const,
  recs: (t: string | null) => ["referral", "recommendations", t] as const,
  history: (t: string | null, type: string, id: string) =>
    ["referral", "history", t, type, id] as const,
};

const repo = () => getRepositories().referral;

/* ==================== UNITS ==================== */
export function useReferralUnits(tenantId: string | null) {
  return useQuery({
    queryKey: qk.units(tenantId),
    enabled: !!tenantId,
    queryFn: async () => (await repo().listUnits(tenantId!)) as ReferralUnit[],
  });
}
export function useSaveReferralUnit(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ReferralUnit> & { id?: string }) => {
      if (!tenantId) throw new Error("Missing tenant");
      await repo().upsertUnit(tenantId, input);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.units(tenantId) }),
  });
}
export function useDeleteReferralUnit(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repo().deleteUnit(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.units(tenantId) }),
  });
}

/* ==================== PLANS ==================== */
export function useReferralPlans(tenantId: string | null) {
  return useQuery({
    queryKey: qk.plans(tenantId),
    enabled: !!tenantId,
    queryFn: async () => (await repo().listPlans(tenantId!)) as ReferralPlan[],
  });
}
export function useSaveReferralPlan(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ReferralPlan> & { id?: string }) => {
      if (!tenantId) throw new Error("Missing tenant");
      await repo().upsertPlan(tenantId, input);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.plans(tenantId) }),
  });
}
export function useDeleteReferralPlan(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repo().deletePlan(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.plans(tenantId) }),
  });
}

export function useReferralPlan(tenantId: string | null, planId: string | null) {
  return useQuery({
    queryKey: qk.plan(tenantId, planId ?? ""),
    enabled: !!tenantId && !!planId,
    queryFn: async () => await repo().getPlan(tenantId!, planId!),
  });
}

/* ==================== PLAN GOALS ==================== */
export function useReferralPlanGoals(tenantId: string | null, planId: string | null) {
  return useQuery({
    queryKey: qk.goals(tenantId, planId ?? ""),
    enabled: !!tenantId && !!planId,
    queryFn: async () => (await repo().listPlanGoals(tenantId!, planId!)) as ReferralPlanGoal[],
  });
}
export function useSaveReferralPlanGoal(tenantId: string | null, planId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ReferralPlanGoal> & { id?: string }) => {
      if (!tenantId || !planId) throw new Error("Missing tenant/plan");
      await repo().upsertPlanGoal(tenantId, { ...input, plan_id: planId });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.goals(tenantId, planId ?? "") }),
  });
}
export function useDeleteReferralPlanGoal(tenantId: string | null, planId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repo().deletePlanGoal(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.goals(tenantId, planId ?? "") }),
  });
}

export function useActivitiesByPlan(tenantId: string | null, planId: string | null) {
  return useQuery({
    queryKey: qk.activitiesByPlan(tenantId, planId ?? ""),
    enabled: !!tenantId && !!planId,
    queryFn: async () =>
      (await repo().listActivitiesByPlan(tenantId!, planId!)) as ReferralActivity[],
  });
}
export function useReferralActivities(tenantId: string | null) {
  return useQuery({
    queryKey: qk.activities(tenantId),
    enabled: !!tenantId,
    queryFn: async () => (await repo().listActivities(tenantId!)) as ReferralActivity[],
  });
}
export function useSaveReferralActivity(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ReferralActivity> & { id?: string }) => {
      if (!tenantId) throw new Error("Missing tenant");
      await repo().upsertActivity(tenantId, input);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["referral", "activities"] }),
  });
}
export function useDeleteReferralActivity(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repo().deleteActivity(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["referral", "activities"] }),
    meta: { tenantId },
  });
}

/* ==================== RECOMMENDATIONS ==================== */
export function useReferralRecommendations(tenantId: string | null) {
  return useQuery({
    queryKey: qk.recs(tenantId),
    enabled: !!tenantId,
    queryFn: async () => (await repo().listRecommendations(tenantId!)) as ReferralRecommendation[],
  });
}
export function useSaveReferralRecommendation(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ReferralRecommendation> & { id?: string }) => {
      if (!tenantId) throw new Error("Missing tenant");
      await repo().upsertRecommendation(tenantId, input);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.recs(tenantId) }),
  });
}
export function useDeleteReferralRecommendation(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await repo().deleteRecommendation(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.recs(tenantId) }),
  });
}

/* ==================== WORKFLOW ==================== */
export function useTransitionStatus(_tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      entityType: ReferralEntityType;
      entityId: string;
      newStatus: string;
      note?: string;
    }) => {
      await repo().transitionStatus(args);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["referral"] });
    },
  });
}

export function useStatusHistory(
  tenantId: string | null,
  entityType: ReferralEntityType,
  entityId: string | null,
) {
  return useQuery({
    queryKey: qk.history(tenantId, entityType, entityId ?? ""),
    enabled: !!tenantId && !!entityId,
    queryFn: async () =>
      (await repo().listStatusHistory(tenantId!, entityType, entityId!)) as StatusHistoryRow[],
  });
}

/* ==================== PROGRESS OVERRIDE HISTORY ==================== */
const progressQK = (t: string | null, planId: string) =>
  ["referral", "progressOverrides", t, planId] as const;

export function useProgressOverrideHistory(tenantId: string | null, planId: string | null) {
  return useQuery({
    queryKey: progressQK(tenantId, planId ?? ""),
    enabled: !!tenantId && !!planId,
    queryFn: async () =>
      (await repo().listProgressOverrides(tenantId!, planId!)) as ReferralProgressOverride[],
  });
}

export function useLogProgressOverride(tenantId: string | null, planId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Omit<ReferralProgressOverrideInput, "tenant_id" | "plan_id">) => {
      if (!tenantId || !planId) throw new Error("Missing tenant/plan");
      await repo().logProgressOverride({ ...input, tenant_id: tenantId, plan_id: planId });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: progressQK(tenantId, planId ?? "") }),
  });
}

/* ==================== PLAN-WIDE CHANGE HISTORY ==================== */
export interface PlanChangeHistoryEntry {
  id: string;
  kind: "STATUS" | "PROGRESS";
  entity_type: "plan" | "goal" | "activity";
  entity_id: string;
  entity_label: string;
  previous_value: string | null;
  new_value: string | null;
  auto_value: number | null;
  note: string | null;
  actor_id: string | null;
  actor_name: string | null;
  changed_at: string;
}

export function usePlanChangeHistory(tenantId: string | null, planId: string | null) {
  return useQuery<PlanChangeHistoryEntry[]>({
    queryKey: ["referral", "planChangeHistory", tenantId, planId],
    enabled: !!tenantId && !!planId,
    queryFn: async () => {
      const repos = getRepositories();
      const t = tenantId!;
      const pid = planId!;
      const [goals, activities, overrides, planHist] = await Promise.all([
        repos.referral.listPlanGoals(t, pid),
        repos.referral.listActivitiesByPlan(t, pid),
        repos.referral.listProgressOverrides(t, pid),
        repos.referral.listStatusHistory(t, "plan", pid),
      ]);
      const goalMap = new Map(goals.map((g) => [g.id, g.title]));
      const actMap = new Map(activities.map((a) => [a.id, a.title]));
      const entityIds = [...goals.map((g) => g.id), ...activities.map((a) => a.id)];
      const otherHist =
        entityIds.length > 0 ? await repos.referral.listStatusHistoryForEntities(t, entityIds) : [];
      const allStatus = [...planHist, ...otherHist];

      const actorIds = Array.from(
        new Set(
          [...allStatus, ...overrides].map((r) => r.actor_id).filter((x): x is string => !!x),
        ),
      );
      let names = new Map<string, string>();
      if (actorIds.length > 0) {
        try {
          const profs = await repos.identityAdmin.listProfilesByAuthUserIds(actorIds);
          names = new Map(profs.map((p) => [p.auth_user_id, p.display_name]));
        } catch (e) {
          console.warn("actor name lookup failed", e);
        }
      }

      const entries: PlanChangeHistoryEntry[] = [];
      for (const h of allStatus) {
        const et = h.entity_type as "plan" | "goal" | "activity";
        const label =
          et === "plan"
            ? "Kế hoạch"
            : et === "goal"
              ? (goalMap.get(h.entity_id) ?? "(mục tiêu đã xoá)")
              : (actMap.get(h.entity_id) ?? "(hoạt động đã xoá)");
        entries.push({
          id: h.id,
          kind: "STATUS",
          entity_type: et,
          entity_id: h.entity_id,
          entity_label: label,
          previous_value: h.previous_status,
          new_value: h.new_status,
          auto_value: null,
          note: h.note,
          actor_id: h.actor_id,
          actor_name: h.actor_id ? (names.get(h.actor_id) ?? null) : null,
          changed_at: h.changed_at,
        });
      }
      for (const o of overrides) {
        const isGoal = o.scope === "GOAL" && !!o.goal_id;
        entries.push({
          id: o.id,
          kind: "PROGRESS",
          entity_type: isGoal ? "goal" : "plan",
          entity_id: isGoal ? o.goal_id! : pid,
          entity_label: isGoal
            ? (goalMap.get(o.goal_id!) ?? o.note ?? "(mục tiêu đã xoá)")
            : "Kế hoạch",
          previous_value: o.previous_value == null ? null : String(o.previous_value),
          new_value: o.new_value == null ? null : String(o.new_value),
          auto_value: o.auto_value == null ? null : Number(o.auto_value),
          note: null,
          actor_id: o.actor_id,
          actor_name: o.actor_id ? (names.get(o.actor_id) ?? null) : null,
          changed_at: o.changed_at,
        });
      }
      entries.sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime());
      return entries;
    },
  });
}

export function useLogStatusChange(tenantId: string | null, planId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      entity_type: ReferralEntityType;
      entity_id: string;
      previous_status: string | null;
      new_status: string;
      note?: string | null;
      actor_id?: string | null;
    }) => {
      if (!tenantId) throw new Error("Missing tenant");
      await repo().logStatusChange({ ...input, tenant_id: tenantId });
    },
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["referral", "planChangeHistory", tenantId, planId],
      }),
  });
}

/* ==================== ACTIVITY CHANGE HISTORY ==================== */
export type ReferralActivityHistoryEntry = ReferralActivityHistoryRecord & {
  actor_name: string | null;
};

export function useActivityHistory(tenantId: string | null, activityId: string | null) {
  return useQuery<ReferralActivityHistoryEntry[]>({
    queryKey: ["referral", "activityHistory", tenantId, activityId],
    enabled: !!tenantId && !!activityId,
    queryFn: async () => {
      const repos = getRepositories();
      const list = await repos.referral.listActivityHistory(tenantId!, activityId!);
      const actorIds = Array.from(
        new Set(list.map((r) => r.actor_id).filter((x): x is string => !!x)),
      );
      let names = new Map<string, string>();
      if (actorIds.length > 0) {
        try {
          const profs = await repos.identityAdmin.listProfilesByAuthUserIds(actorIds);
          names = new Map(profs.map((p) => [p.auth_user_id, p.display_name]));
        } catch (e) {
          console.warn("actor name lookup failed", e);
        }
      }
      return list.map((h) => ({
        ...h,
        actor_name: h.actor_id ? (names.get(h.actor_id) ?? null) : null,
      }));
    },
  });
}
