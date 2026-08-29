import type {
  ReferralActivityRecord,
  ReferralPlanGoalRecord,
  ReferralPlanRecord,
  ReferralProgressOverrideRecord,
  ReferralRecommendationRecord,
  ReferralRepository,
  ReferralStatusHistoryRecord,
  ReferralUnitRecord,
} from "@/data/contracts/referral-repository";

export function createMockReferralRepository(): ReferralRepository {
  const units: ReferralUnitRecord[] = [];
  const plans: ReferralPlanRecord[] = [];
  const activities: ReferralActivityRecord[] = [];
  const recs: ReferralRecommendationRecord[] = [];
  const goals: ReferralPlanGoalRecord[] = [];
  const history: ReferralStatusHistoryRecord[] = [];
  const overrides: ReferralProgressOverrideRecord[] = [];

  const now = () => new Date().toISOString();

  return {
    async listUnits(t) {
      return units.filter((u) => u.tenant_id === t);
    },
    async upsertUnit(t, input) {
      if (input.id) {
        const i = units.findIndex((u) => u.id === input.id);
        if (i >= 0) units[i] = { ...units[i], ...input, tenant_id: t, updated_at: now() };
      } else {
        units.push({
          id: crypto.randomUUID(),
          tenant_id: t,
          code: input.code ?? "",
          name: input.name ?? "",
          short_name: input.short_name ?? null,
          level: input.level ?? "OTHER",
          status: input.status ?? "ACTIVE",
          parent_id: input.parent_id ?? null,
          address: input.address ?? null,
          province_code: input.province_code ?? null,
          contact_person: input.contact_person ?? null,
          phone: input.phone ?? null,
          email: input.email ?? null,
          created_at: now(),
          updated_at: now(),
        });
      }
    },
    async deleteUnit(id) {
      const i = units.findIndex((u) => u.id === id);
      if (i >= 0) units.splice(i, 1);
    },

    async listPlans(t) {
      return plans.filter((p) => p.tenant_id === t);
    },
    async upsertPlan(t, input) {
      if (input.id) {
        const i = plans.findIndex((p) => p.id === input.id);
        if (i >= 0) plans[i] = { ...plans[i], ...input, tenant_id: t, updated_at: now() };
      } else {
        plans.push({
          id: crypto.randomUUID(),
          tenant_id: t,
          unit_id: input.unit_id ?? null,
          code: input.code ?? "",
          title: input.title ?? "",
          description: input.description ?? null,
          start_date: input.start_date ?? null,
          end_date: input.end_date ?? null,
          status: input.status ?? "DRAFT",
          progress_override_percent: input.progress_override_percent ?? null,
          created_at: now(),
          updated_at: now(),
        });
      }
    },
    async deletePlan(id) {
      const i = plans.findIndex((p) => p.id === id);
      if (i >= 0) plans.splice(i, 1);
    },
    async getPlan(t, id) {
      return plans.find((p) => p.id === id && p.tenant_id === t) ?? null;
    },

    async listPlanGoals(t, planId) {
      return goals
        .filter((g) => g.tenant_id === t && g.plan_id === planId)
        .sort((a, b) => a.sort_order - b.sort_order);
    },
    async upsertPlanGoal(t, input) {
      if (input.id) {
        const i = goals.findIndex((g) => g.id === input.id);
        if (i >= 0) goals[i] = { ...goals[i], ...input, tenant_id: t, updated_at: now() };
      } else {
        goals.push({
          id: crypto.randomUUID(),
          tenant_id: t,
          plan_id: input.plan_id ?? "",
          title: input.title ?? "",
          description: input.description ?? null,
          target_value: input.target_value ?? null,
          actual_value: input.actual_value ?? null,
          unit_of_measure: input.unit_of_measure ?? null,
          deadline: input.deadline ?? null,
          assignee: input.assignee ?? null,
          status: input.status ?? "PENDING",
          progress_override_percent: input.progress_override_percent ?? null,
          sort_order: input.sort_order ?? 0,
          created_at: now(),
          updated_at: now(),
        });
      }
    },
    async deletePlanGoal(id) {
      const i = goals.findIndex((g) => g.id === id);
      if (i >= 0) goals.splice(i, 1);
    },

    async listActivitiesByPlan(t, planId) {
      return activities.filter((a) => a.tenant_id === t && a.plan_id === planId);
    },

    async listActivities(t) {
      return activities.filter((a) => a.tenant_id === t);
    },
    async upsertActivity(t, input) {
      const nextGoalIds = Array.isArray(input.goal_ids)
        ? Array.from(new Set(input.goal_ids.filter(Boolean)))
        : undefined;
      const legacyGoalId =
        nextGoalIds !== undefined ? (nextGoalIds[0] ?? null) : (input.goal_id ?? null);
      if (input.id) {
        const i = activities.findIndex((a) => a.id === input.id);
        if (i >= 0) {
          activities[i] = {
            ...activities[i],
            ...input,
            goal_id: legacyGoalId,
            goal_ids: nextGoalIds ?? activities[i].goal_ids,
            tenant_id: t,
            updated_at: now(),
          };
        }
      } else {
        activities.push({
          id: crypto.randomUUID(),
          tenant_id: t,
          plan_id: input.plan_id ?? null,
          goal_id: legacyGoalId,
          goal_ids: nextGoalIds ?? (legacyGoalId ? [legacyGoalId] : []),
          unit_id: input.unit_id ?? null,
          title: input.title ?? "",
          description: input.description ?? null,
          activity_type: input.activity_type ?? "OTHER",
          activity_date: input.activity_date ?? null,
          location: input.location ?? null,
          performer: input.performer ?? null,
          status: input.status ?? "PLANNED",
          created_at: now(),
          updated_at: now(),
        });
      }
    },
    async deleteActivity(id) {
      const i = activities.findIndex((a) => a.id === id);
      if (i >= 0) activities.splice(i, 1);
    },
    async listActivityHistory(_t, _activityId) {
      return [];
    },

    async listRecommendations(t) {
      return recs.filter((r) => r.tenant_id === t);
    },
    async upsertRecommendation(t, input) {
      if (input.id) {
        const i = recs.findIndex((r) => r.id === input.id);
        if (i >= 0) recs[i] = { ...recs[i], ...input, tenant_id: t, updated_at: now() };
      } else {
        recs.push({
          id: crypto.randomUUID(),
          tenant_id: t,
          unit_id: input.unit_id ?? null,
          plan_id: input.plan_id ?? null,
          code: input.code ?? "",
          title: input.title ?? "",
          description: input.description ?? null,
          priority: input.priority ?? "MEDIUM",
          status: input.status ?? "PENDING",
          issued_at: input.issued_at ?? now(),
          due_at: input.due_at ?? null,
          resolved_at: input.resolved_at ?? null,
          resolution_note: input.resolution_note ?? null,
          created_at: now(),
          updated_at: now(),
        });
      }
    },
    async deleteRecommendation(id) {
      const i = recs.findIndex((r) => r.id === id);
      if (i >= 0) recs.splice(i, 1);
    },

    async transitionStatus(input) {
      history.push({
        id: crypto.randomUUID(),
        tenant_id: "",
        entity_type: input.entityType,
        entity_id: input.entityId,
        previous_status: null,
        new_status: input.newStatus,
        note: input.note ?? null,
        actor_id: null,
        changed_at: now(),
      });
    },
    async listStatusHistory(tenantId, entityType, entityId) {
      return history.filter(
        (h) =>
          (h.tenant_id === tenantId || h.tenant_id === "") &&
          h.entity_type === entityType &&
          h.entity_id === entityId,
      );
    },
    async listStatusHistoryForEntities(tenantId, entityIds) {
      const set = new Set(entityIds);
      return history
        .filter((h) => h.tenant_id === tenantId && set.has(h.entity_id))
        .sort((a, b) => b.changed_at.localeCompare(a.changed_at));
    },
    async logStatusChange(input) {
      history.push({
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        entity_type: input.entity_type,
        entity_id: input.entity_id,
        previous_status: input.previous_status,
        new_status: input.new_status,
        note: input.note ?? null,
        actor_id: input.actor_id ?? null,
        changed_at: now(),
      });
    },
    async listProgressOverrides(tenantId, planId) {
      return overrides.filter((o) => o.tenant_id === tenantId && o.plan_id === planId);
    },
    async logProgressOverride(input) {
      overrides.push({
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        plan_id: input.plan_id,
        goal_id: input.goal_id ?? null,
        scope: input.scope,
        previous_value: input.previous_value,
        new_value: input.new_value,
        auto_value: input.auto_value ?? null,
        note: input.note ?? null,
        actor_id: input.actor_id ?? null,
        changed_at: now(),
      });
    },
  };
}
