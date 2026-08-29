// ============================================================================
// BE-1.7 Turn B2 — Current-user inbox writer contract.
//
// SAFE, current-user-only mutations backed by SECURITY DEFINER RPCs which each
// enforce `resolved_user_id = current_application_user_id()`. This surface
// deliberately EXCLUDES system methods (publish, cancel, delivery attempts,
// template administration, tenant-policy administration). Those live in
// server-only contracts under `src/server/notifications/contracts/`.
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type { UpsertPreferenceCommand } from "@/lib/notifications/dto";

export interface MarkAllReadInput {
  readonly tenantId?: EntityId | null;
  readonly before?: string | null; // ISO-8601 timestamp
}

export interface NotificationInboxWriter {
  markRead(id: EntityId): Promise<Result<void>>;
  markUnread(id: EntityId): Promise<Result<void>>;
  archive(id: EntityId): Promise<Result<void>>;
  unarchive(id: EntityId): Promise<Result<void>>;
  markAllRead(input?: MarkAllReadInput): Promise<Result<number>>;
  archiveBulk(ids: readonly EntityId[]): Promise<Result<number>>;
  upsertPreference(cmd: UpsertPreferenceCommand): Promise<Result<EntityId>>;
  resetPreference(preferenceId: EntityId): Promise<Result<void>>;
}
