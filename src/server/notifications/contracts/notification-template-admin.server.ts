// ============================================================================
// BE-1.7 Turn B2 — SERVER-ONLY template administration contract.
// TYPES ONLY. Backed later by `publish_notification_template_version` and
// `retire_notification_template_version` RPCs.
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";

export interface NotificationTemplateAdminRepository {
  publish(templateVersionId: EntityId): Promise<Result<void>>;
  retire(templateVersionId: EntityId, reason: string): Promise<Result<void>>;
}
