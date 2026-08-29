import { supabaseClient } from "@/data/client/supabase-client";
import type { Database } from "@/integrations/supabase/types";
import type {
  ReferralActivityRecord,
  ReferralActivityHistoryRecord,
  ReferralActivityUpsertInput,
  ReferralPlanGoalRecord,
  ReferralPlanGoalUpsertInput,
  ReferralPlanRecord,
  ReferralPlanUpsertInput,
  ReferralRecommendationRecord,
  ReferralRecommendationUpsertInput,
  ReferralRepository,
  ReferralStatusHistoryRecord,
  ReferralTransitionInput,
  ReferralUnitRecord,
  ReferralUnitUpsertInput,
  ReferralEntityType,
  ReferralProgressOverrideRecord,
} from "@/data/contracts/referral-repository";

type UnitInsert = Database["public"]["Tables"]["referral_units"]["Insert"];
type PlanInsert = Database["public"]["Tables"]["referral_plans"]["Insert"];
type ActivityInsert = Database["public"]["Tables"]["referral_activities"]["Insert"];
type RecInsert = Database["public"]["Tables"]["referral_recommendations"]["Insert"];
type GoalInsert = Database["public"]["Tables"]["referral_plan_goals"]["Insert"];

type ActivityRowWithGoals = Database["public"]["Tables"]["referral_activities"]["Row"] & {
  referral_activity_goals?: { goal_id: string }[] | null;
};

function mapActivityRow(row: ActivityRowWithGoals): ReferralActivityRecord {
  const linked = Array.isArray(row.referral_activity_goals)
    ? row.referral_activity_goals.map((r) => r.goal_id)
    : [];
  const goalIds =
    linked.length > 0 ? Array.from(new Set(linked)) : row.goal_id ? [row.goal_id] : [];
  const { referral_activity_goals: _omit, ...rest } = row;
  void _omit;
  return { ...rest, goal_ids: goalIds } as ReferralActivityRecord;
}

export function createSupabaseReferralRepository(): ReferralRepository {
  return {
    // ---------- Units ----------
    async listUnits(tenantId) {
      const { data, error } = await supabaseClient
        .from("referral_units")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("name");
      if (error) throw error;
      return (data ?? []) as ReferralUnitRecord[];
    },
    async upsertUnit(tenantId, input: ReferralUnitUpsertInput) {
      const payload = { ...input, tenant_id: tenantId } as UnitInsert;
      if (input.id) {
        const { error } = await supabaseClient
          .from("referral_units")
          .update(payload)
          .eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseClient.from("referral_units").insert(payload);
        if (error) throw error;
      }
    },
    async deleteUnit(id) {
      const { error } = await supabaseClient.from("referral_units").delete().eq("id", id);
      if (error) throw error;
    },

    // ---------- Plans ----------
    async listPlans(tenantId) {
      const { data, error } = await supabaseClient
        .from("referral_plans")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ReferralPlanRecord[];
    },
    async upsertPlan(tenantId, input: ReferralPlanUpsertInput) {
      const payload = { ...input, tenant_id: tenantId } as PlanInsert;
      if (input.id) {
        const { error } = await supabaseClient
          .from("referral_plans")
          .update(payload)
          .eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseClient.from("referral_plans").insert(payload);
        if (error) throw error;
      }
    },
    async deletePlan(id) {
      const { error } = await supabaseClient.from("referral_plans").delete().eq("id", id);
      if (error) throw error;
    },
    async getPlan(tenantId, id) {
      const { data, error } = await supabaseClient
        .from("referral_plans")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as ReferralPlanRecord | null) ?? null;
    },

    // ---------- Plan goals ----------
    async listPlanGoals(tenantId, planId) {
      const { data, error } = await supabaseClient
        .from("referral_plan_goals")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("plan_id", planId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as ReferralPlanGoalRecord[];
    },
    async upsertPlanGoal(tenantId, input: ReferralPlanGoalUpsertInput) {
      const payload = { ...input, tenant_id: tenantId } as GoalInsert;
      if (input.id) {
        const { error } = await supabaseClient
          .from("referral_plan_goals")
          .update(payload)
          .eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseClient.from("referral_plan_goals").insert(payload);
        if (error) throw error;
      }
    },
    async deletePlanGoal(id) {
      const { error } = await supabaseClient.from("referral_plan_goals").delete().eq("id", id);
      if (error) throw error;
    },

    async listActivitiesByPlan(tenantId, planId) {
      const { data, error } = await supabaseClient
        .from("referral_activities")
        .select("*, referral_activity_goals(goal_id)")
        .eq("tenant_id", tenantId)
        .eq("plan_id", planId)
        .order("activity_date", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []).map(mapActivityRow);
    },

    // ---------- Activities ----------
    async listActivities(tenantId) {
      const { data, error } = await supabaseClient
        .from("referral_activities")
        .select("*, referral_activity_goals(goal_id)")
        .eq("tenant_id", tenantId)
        .order("activity_date", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return (data ?? []).map(mapActivityRow);
    },
    async upsertActivity(tenantId, input: ReferralActivityUpsertInput) {
      const nextGoalIds = Array.isArray(input.goal_ids)
        ? Array.from(new Set(input.goal_ids.filter(Boolean)))
        : undefined;
      const legacyGoalId =
        nextGoalIds !== undefined ? (nextGoalIds[0] ?? null) : (input.goal_id ?? null);
      const { goal_ids: _omit, ...rest } = input;
      void _omit;
      const payload = {
        ...rest,
        goal_id: legacyGoalId,
        tenant_id: tenantId,
      } as ActivityInsert;

      let activityId: string;
      if (input.id) {
        const { error } = await supabaseClient
          .from("referral_activities")
          .update(payload)
          .eq("id", input.id);
        if (error) throw error;
        activityId = input.id;
      } else {
        const { data, error } = await supabaseClient
          .from("referral_activities")
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        activityId = data.id;
      }

      // Sync junction table only if caller explicitly provided goal_ids.
      if (nextGoalIds !== undefined) {
        const { error: delErr } = await supabaseClient
          .from("referral_activity_goals")
          .delete()
          .eq("activity_id", activityId);
        if (delErr) throw delErr;
        if (nextGoalIds.length > 0) {
          const { error: insErr } = await supabaseClient.from("referral_activity_goals").insert(
            nextGoalIds.map((gid) => ({
              activity_id: activityId,
              goal_id: gid,
              tenant_id: tenantId,
            })),
          );
          if (insErr) throw insErr;
        }
      }
    },
    async deleteActivity(id) {
      const { error } = await supabaseClient.from("referral_activities").delete().eq("id", id);
      if (error) throw error;
    },
    async listActivityHistory(tenantId, activityId) {
      const { data, error } = await (
        supabaseClient as unknown as {
          from: (t: string) => {
            select: (c: string) => {
              eq: (
                c: string,
                v: string,
              ) => {
                eq: (
                  c: string,
                  v: string,
                ) => {
                  order: (
                    c: string,
                    o: { ascending: boolean },
                  ) => Promise<{ data: unknown; error: unknown }>;
                };
              };
            };
          };
        }
      )
        .from("referral_activity_history")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("activity_id", activityId)
        .order("changed_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ReferralActivityHistoryRecord[];
    },

    // ---------- Recommendations ----------
    async listRecommendations(tenantId) {
      const { data, error } = await supabaseClient
        .from("referral_recommendations")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("issued_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ReferralRecommendationRecord[];
    },
    async upsertRecommendation(tenantId, input: ReferralRecommendationUpsertInput) {
      const payload = { ...input, tenant_id: tenantId } as RecInsert;
      if (input.id) {
        const { error } = await supabaseClient
          .from("referral_recommendations")
          .update(payload)
          .eq("id", input.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseClient.from("referral_recommendations").insert(payload);
        if (error) throw error;
      }
    },
    async deleteRecommendation(id) {
      const { error } = await supabaseClient.from("referral_recommendations").delete().eq("id", id);
      if (error) throw error;
    },

    // ---------- Workflow ----------
    async transitionStatus(input: ReferralTransitionInput) {
      // Params match SQL 1:1 — see migration referral_transition_status(text, uuid, text, text)
      const { error } = await supabaseClient.rpc("referral_transition_status", {
        p_entity_type: input.entityType,
        p_entity_id: input.entityId,
        p_new_status: input.newStatus,
        p_note: input.note ?? undefined,
      });
      if (error) throw error;
    },
    async listStatusHistory(tenantId: string, entityType: ReferralEntityType, entityId: string) {
      const { data, error } = await supabaseClient
        .from("referral_status_history")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("entity_type", entityType)
        .eq("entity_id", entityId)
        .order("changed_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ReferralStatusHistoryRecord[];
    },
    async listStatusHistoryForEntities(tenantId, entityIds) {
      if (entityIds.length === 0) return [];
      const { data, error } = await supabaseClient
        .from("referral_status_history")
        .select("*")
        .eq("tenant_id", tenantId)
        .in("entity_id", entityIds as string[])
        .order("changed_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ReferralStatusHistoryRecord[];
    },
    async logStatusChange(input) {
      const { error } = await supabaseClient.from("referral_status_history").insert({
        tenant_id: input.tenant_id,
        entity_type: input.entity_type,
        entity_id: input.entity_id,
        previous_status: input.previous_status,
        new_status: input.new_status,
        note: input.note ?? null,
        actor_id: input.actor_id ?? null,
      });
      if (error) throw error;
    },

    // ---------- Progress override history ----------
    async listProgressOverrides(tenantId, planId) {
      const { data, error } = await supabaseClient
        .from("referral_progress_overrides")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("plan_id", planId)
        .order("changed_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as ReferralProgressOverrideRecord[];
    },
    async logProgressOverride(input) {
      const { error } = await supabaseClient.from("referral_progress_overrides").insert({
        tenant_id: input.tenant_id,
        plan_id: input.plan_id,
        goal_id: input.goal_id ?? null,
        scope: input.scope,
        previous_value: input.previous_value,
        new_value: input.new_value,
        auto_value: input.auto_value ?? null,
        note: input.note ?? null,
        actor_id: input.actor_id ?? null,
      });
      if (error) throw error;
    },
  };
}
