// ============================================================================
// BE-1.7 Turn B4b — Background job handler: notification.dispatch.v1
//
// Wired into the BE-1.6 handler registry. The handler receives a channel from
// the job payload and delegates a single tick to the NotificationDeliveryService.
// The service owns claim/lease/attempt/complete flow via trusted RPCs — this
// handler is a thin worker-runtime shim.
//
// Payload shape (validated at handler boundary):
//   {
//     "channel": "IN_APP" | "EMAIL" | "SMS" | "PUSH" | "WEBHOOK" | "VOICE",
//     "batchSize"?: number,
//     "leaseSeconds"?: number
//   }
// ============================================================================

import type {
  BackgroundHandlerContext,
  BackgroundHandlerResult,
  BackgroundJobHandler,
} from "../job-handler-registry";
import { NOTIFICATION_CHANNELS, type NotificationChannel } from "@/domain/entities/notification";
import type { NotificationDeliveryService } from "../../notifications/notification-delivery-service.server";

export interface NotificationDispatchHandlerDeps {
  /** Resolver returns a DeliveryService bound to the caller's worker identity. */
  resolveService(ctx: BackgroundHandlerContext): NotificationDeliveryService;
}

export function createNotificationDispatchHandler(
  deps: NotificationDispatchHandlerDeps,
): BackgroundJobHandler {
  return {
    jobKey: "notification.dispatch.v1",
    jobVersion: 1,
    async execute(ctx: BackgroundHandlerContext): Promise<BackgroundHandlerResult> {
      const parsed = parsePayload(ctx.payload);
      if (!parsed.ok) {
        return {
          outcome: "FAILED_PERMANENT",
          errorCode: "invalid_payload",
          errorSummary: parsed.error,
        };
      }
      const service = deps.resolveService(ctx);
      try {
        const tally = await service.tick(parsed.value.channel, ctx.signal);
        return {
          outcome: "SUCCEEDED",
          resultSummary: {
            channel: parsed.value.channel,
            claimed: tally.claimed,
            processed: tally.processed,
            succeeded: tally.succeeded,
            retried: tally.retried,
            failed: tally.failed,
            suppressed: tally.suppressed,
            cancelled: tally.cancelled,
          },
        };
      } catch (e) {
        return {
          outcome: "FAILED_RETRYABLE",
          errorCode: "dispatch_exception",
          errorSummary: e instanceof Error ? e.message.slice(0, 500) : String(e).slice(0, 500),
        };
      }
    },
  };
}

interface ParsedPayload {
  readonly channel: NotificationChannel;
}

function parsePayload(
  raw: Record<string, unknown>,
): { ok: true; value: ParsedPayload } | { ok: false; error: string } {
  const channelRaw = raw["channel"];
  if (typeof channelRaw !== "string") {
    return { ok: false, error: "payload.channel must be a string" };
  }
  if (!NOTIFICATION_CHANNELS.includes(channelRaw as NotificationChannel)) {
    return { ok: false, error: `payload.channel invalid: ${channelRaw}` };
  }
  return { ok: true, value: { channel: channelRaw as NotificationChannel } };
}
