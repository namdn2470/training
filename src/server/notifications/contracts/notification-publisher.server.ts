// ============================================================================
// BE-1.7 Turn B2 — SERVER-ONLY contract for the notification publisher.
//
// TYPES ONLY. NO RUNTIME IMPLEMENTATION IN B2. The Turn B4 provider will
// implement this contract using the `create_notification` / `cancel_notification`
// SECURITY DEFINER RPCs via `supabaseAdmin` inside verified server functions.
//
// Filename suffix `.server.ts` invokes template import protection: this module
// cannot be reached from any client bundle. If a browser file imports it, the
// build fails.
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type { ValidatedCreateNotificationCommand } from "@/lib/notifications/dto";

export interface NotificationPublisher {
  publish(cmd: ValidatedCreateNotificationCommand): Promise<Result<EntityId>>;
  cancel(notificationId: EntityId, reason: string): Promise<Result<void>>;
}
