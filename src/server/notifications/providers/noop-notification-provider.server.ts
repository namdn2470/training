// ============================================================================
// BE-1.7 Turn B4b — Noop notification provider (SERVER-ONLY).
//
// Rules:
//   - NEVER returns ACCEPTED or DELIVERED.
//   - Always returns SUPPRESSED with providerCode "noop.suppressed".
//   - Used as the default binding for channels without a real transport
//     configured in the current environment, so the delivery service records
//     a stable suppression attempt instead of silently succeeding.
// ============================================================================

import type { NotificationChannel } from "@/domain/entities/notification";
import type {
  NotificationDispatch,
  NotificationProvider,
  NotificationProviderResult,
  NotificationProviderSendOptions,
} from "./notification-provider.server";
import { freezeProviderResult } from "./notification-provider.server";

export class NoopNotificationProvider implements NotificationProvider {
  readonly providerCode = "noop.suppressed";
  constructor(readonly channel: NotificationChannel) {}

  async send(
    _dispatch: NotificationDispatch,
    _options: NotificationProviderSendOptions,
  ): Promise<NotificationProviderResult> {
    return freezeProviderResult({
      outcome: "SUPPRESSED",
      providerCode: this.providerCode,
      providerMessageId: null,
      errorCode: "channel_not_configured",
      errorMessage: "Notification channel has no active provider bound in this environment.",
      durationMs: 0,
    });
  }
}
