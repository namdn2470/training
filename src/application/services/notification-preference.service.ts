// ============================================================================
// BE-1.7 Turn B3 — NotificationPreferenceService (orchestration only).
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type { NotificationRepository } from "@/data/contracts/notification-repository";
import type { NotificationInboxWriter } from "@/data/contracts/notification-inbox-writer";
import {
  validateUpsertPreferenceCommand,
  type UpsertPreferenceCommand,
} from "@/lib/notifications/dto";
import type { NotificationPreferenceRow } from "@/domain/entities/notification-inbox";

export class NotificationPreferenceService {
  constructor(
    private readonly repo: NotificationRepository,
    private readonly writer: NotificationInboxWriter,
  ) {}

  list(): Promise<Result<readonly NotificationPreferenceRow[]>> {
    return this.repo.getPreferences();
  }

  upsert(cmd: UpsertPreferenceCommand): Promise<Result<EntityId>> {
    // Repository/adapter also validates; validating here guarantees the service
    // contract holds even for mock adapters that skip validation.
    validateUpsertPreferenceCommand(cmd);
    return this.writer.upsertPreference(cmd);
  }

  reset(preferenceId: EntityId): Promise<Result<void>> {
    return this.writer.resetPreference(preferenceId);
  }
}
