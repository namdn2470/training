// ============================================================================
// BE-1.7 Turn B2 — SERVER-ONLY tenant-policy administration contract.
// TYPES ONLY. Backed later by `update_notification_tenant_policy` RPC with
// optimistic concurrency (row_version).
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";

export interface TenantPolicyPatch {
  readonly defaultInAppEnabled?: boolean;
  readonly defaultEmailEnabled?: boolean;
  readonly defaultSmsEnabled?: boolean;
  readonly defaultPushEnabled?: boolean;
  readonly allowEmail?: boolean;
  readonly allowSms?: boolean;
  readonly allowPush?: boolean;
  readonly quietHoursDefaultEnabled?: boolean;
  readonly quietHoursStart?: string | null;
  readonly quietHoursEnd?: string | null;
  readonly maxNotificationsPerUserPerHour?: number;
  readonly maxExternalDeliveriesPerUserPerHour?: number;
}

export interface NotificationTenantPolicyAdminRepository {
  update(
    tenantId: EntityId,
    expectedRowVersion: number,
    patch: TenantPolicyPatch,
  ): Promise<Result<number>>;
}
