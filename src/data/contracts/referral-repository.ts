/**
 * Repository contract for the "Chỉ đạo tuyến" (Referral) bounded context.
 * Groups 4 tables (units/plans/activities/recommendations) + 1 workflow RPC
 * + status_history read, because they share a single tenant-scoped RLS group
 * and a single workflow (referral_transition_status) that operates across
 * plan / activity / recommendation entities.
 */

export type UnitLevel = "PROVINCIAL" | "DISTRICT" | "COMMUNE" | "HOSPITAL" | "OTHER";
export type UnitStatus = "ACTIVE" | "INACTIVE";
export type PlanStatus = "DRAFT" | "UPCOMING" | "ONGOING" | "COMPLETED" | "CANCELLED";
export type ActivityStatus = "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type ActivityType =
  "SUPERVISION" | "TRAINING" | "CONSULTATION" | "TRANSFER" | "MEETING" | "OTHER";
export type RecStatus = "PENDING" | "PROCESSING" | "RESOLVED" | "OVERDUE" | "REJECTED";
export type RecPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type ReferralEntityType = "plan" | "activity" | "recommendation" | "goal";

export interface ReferralUnitRecord {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  short_name: string | null;
  level: UnitLevel;
  status: UnitStatus;
  parent_id: string | null;
  address: string | null;
  province_code: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReferralPlanRecord {
  id: string;
  tenant_id: string;
  unit_id: string | null;
  code: string;
  title: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  status: PlanStatus;
  progress_override_percent: number | null;
  created_at: string;
  updated_at: string;
}

export interface ReferralActivityRecord {
  id: string;
  tenant_id: string;
  plan_id: string | null;
  /** @deprecated Kept for backward compat; source of truth is `goal_ids`. */
  goal_id: string | null;
  goal_ids: string[];
  unit_id: string | null;
  title: string;
  description: string | null;
  activity_type: ActivityType;
  activity_date: string | null;
  location: string | null;
  performer: string | null;
  status: ActivityStatus;
  created_at: string;
  updated_at: string;
}

export interface ReferralRecommendationRecord {
  id: string;
  tenant_id: string;
  unit_id: string | null;
  plan_id: string | null;
  code: string;
  title: string;
  description: string | null;
  priority: RecPriority;
  status: RecStatus;
  issued_at: string;
  due_at: string | null;
  resolved_at: string | null;
  resolution_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReferralStatusHistoryRecord {
  id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  previous_status: string | null;
  new_status: string;
  note: string | null;
  actor_id: string | null;
  changed_at: string;
}

export type PlanGoalStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface ReferralPlanGoalRecord {
  id: string;
  tenant_id: string;
  plan_id: string;
  title: string;
  description: string | null;
  target_value: number | null;
  actual_value: number | null;
  unit_of_measure: string | null;
  deadline: string | null;
  assignee: string | null;
  status: PlanGoalStatus;
  progress_override_percent: number | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type ProgressOverrideScope = "PLAN" | "GOAL";

export interface ReferralProgressOverrideRecord {
  id: string;
  tenant_id: string;
  plan_id: string;
  goal_id: string | null;
  scope: ProgressOverrideScope;
  previous_value: number | null;
  new_value: number | null;
  auto_value: number | null;
  note: string | null;
  actor_id: string | null;
  changed_at: string;
}

export interface ReferralProgressOverrideInput {
  tenant_id: string;
  plan_id: string;
  goal_id?: string | null;
  scope: ProgressOverrideScope;
  previous_value: number | null;
  new_value: number | null;
  auto_value?: number | null;
  note?: string | null;
  actor_id?: string | null;
}

export type ReferralUnitUpsertInput = Partial<ReferralUnitRecord> & { id?: string };

export type ReferralActivityHistoryAction = "CREATE" | "UPDATE" | "DELETE";

export interface ReferralActivityHistoryRecord {
  id: string;
  tenant_id: string;
  activity_id: string;
  action: ReferralActivityHistoryAction;
  actor_id: string | null;
  changes: Record<string, unknown>;
  snapshot: Record<string, unknown> | null;
  changed_at: string;
}

export type ReferralPlanUpsertInput = Partial<ReferralPlanRecord> & { id?: string };
export type ReferralActivityUpsertInput = Partial<ReferralActivityRecord> & { id?: string };
export type ReferralRecommendationUpsertInput = Partial<ReferralRecommendationRecord> & {
  id?: string;
};
export type ReferralPlanGoalUpsertInput = Partial<ReferralPlanGoalRecord> & { id?: string };

export interface ReferralTransitionInput {
  entityType: ReferralEntityType;
  entityId: string;
  newStatus: string;
  note?: string;
}

export interface ReferralRepository {
  // Units
  listUnits(tenantId: string): Promise<readonly ReferralUnitRecord[]>;
  upsertUnit(tenantId: string, input: ReferralUnitUpsertInput): Promise<void>;
  deleteUnit(id: string): Promise<void>;

  // Plans
  listPlans(tenantId: string): Promise<readonly ReferralPlanRecord[]>;
  getPlan(tenantId: string, id: string): Promise<ReferralPlanRecord | null>;
  upsertPlan(tenantId: string, input: ReferralPlanUpsertInput): Promise<void>;
  deletePlan(id: string): Promise<void>;

  // Plan goals
  listPlanGoals(tenantId: string, planId: string): Promise<readonly ReferralPlanGoalRecord[]>;
  upsertPlanGoal(tenantId: string, input: ReferralPlanGoalUpsertInput): Promise<void>;
  deletePlanGoal(id: string): Promise<void>;

  // Activities
  listActivities(tenantId: string): Promise<readonly ReferralActivityRecord[]>;
  listActivitiesByPlan(
    tenantId: string,
    planId: string,
  ): Promise<readonly ReferralActivityRecord[]>;
  upsertActivity(tenantId: string, input: ReferralActivityUpsertInput): Promise<void>;
  deleteActivity(id: string): Promise<void>;
  listActivityHistory(
    tenantId: string,
    activityId: string,
  ): Promise<readonly ReferralActivityHistoryRecord[]>;

  // Recommendations
  listRecommendations(tenantId: string): Promise<readonly ReferralRecommendationRecord[]>;
  upsertRecommendation(tenantId: string, input: ReferralRecommendationUpsertInput): Promise<void>;
  deleteRecommendation(id: string): Promise<void>;

  // Workflow
  transitionStatus(input: ReferralTransitionInput): Promise<void>;
  listStatusHistory(
    tenantId: string,
    entityType: ReferralEntityType,
    entityId: string,
  ): Promise<readonly ReferralStatusHistoryRecord[]>;
  listStatusHistoryForEntities(
    tenantId: string,
    entityIds: readonly string[],
  ): Promise<readonly ReferralStatusHistoryRecord[]>;
  logStatusChange(input: {
    tenant_id: string;
    entity_type: ReferralEntityType;
    entity_id: string;
    previous_status: string | null;
    new_status: string;
    note?: string | null;
    actor_id?: string | null;
  }): Promise<void>;

  // Progress override history
  listProgressOverrides(
    tenantId: string,
    planId: string,
  ): Promise<readonly ReferralProgressOverrideRecord[]>;
  logProgressOverride(input: ReferralProgressOverrideInput): Promise<void>;
}
