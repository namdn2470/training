// ============================================================================
// BE-1.7 Turn B4b — Background job handler: notification.expire.v1
//
// Bulk-expires notifications whose `expires_at` has passed by calling the
// SECURITY DEFINER RPC `notifications_expire_due(p_limit)`. RPC returns the
// number of rows expired; the handler surfaces that as the job summary.
// ============================================================================

import type {
  BackgroundHandlerContext,
  BackgroundHandlerResult,
  BackgroundJobHandler,
} from "../job-handler-registry";

export interface NotificationExpirationRpc {
  /** Wraps `notifications_expire_due(p_limit)`. Returns count of expired rows. */
  expireDue(limit: number): Promise<number>;
}

export interface NotificationExpirationHandlerDeps {
  resolveRpc(ctx: BackgroundHandlerContext): NotificationExpirationRpc;
}

export function createNotificationExpirationHandler(
  deps: NotificationExpirationHandlerDeps,
): BackgroundJobHandler {
  return {
    jobKey: "notification.expire.v1",
    jobVersion: 1,
    async execute(ctx: BackgroundHandlerContext): Promise<BackgroundHandlerResult> {
      const limitRaw = ctx.payload["limit"];
      const limit =
        typeof limitRaw === "number" && Number.isFinite(limitRaw) && limitRaw > 0
          ? Math.min(Math.floor(limitRaw), 5000)
          : 500;
      try {
        const expired = await deps.resolveRpc(ctx).expireDue(limit);
        return {
          outcome: "SUCCEEDED",
          resultSummary: { expired, limit },
        };
      } catch (e) {
        return {
          outcome: "FAILED_RETRYABLE",
          errorCode: "expire_exception",
          errorSummary: e instanceof Error ? e.message.slice(0, 500) : String(e).slice(0, 500),
        };
      }
    },
  };
}
