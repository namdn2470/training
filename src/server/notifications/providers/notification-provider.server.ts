// ============================================================================
// BE-1.7 Turn B4b — SERVER-ONLY Notification provider contract.
//
// Providers translate a validated `NotificationDispatch` into a concrete
// transport call (SMTP, SMS gateway, WebPush, HTTP webhook, TTS voice, or
// the in-app inbox side-effect). They MUST be pure functions of the
// dispatch payload plus the abort signal and MUST NOT touch the database,
// call trusted RPCs directly, or throw for expected outcomes.
//
// Filename `.server.ts` invokes the template import boundary — this module
// is unreachable from any browser bundle.
// ============================================================================

import type { EntityId } from "@/domain/common/ids";
import type { NotificationChannel } from "@/domain/entities/notification";

/** Redacted, provider-safe view of the notification about to be dispatched. */
export interface NotificationDispatch {
  readonly deliveryId: EntityId;
  readonly notificationId: EntityId;
  readonly recipientId: EntityId;
  readonly tenantId: EntityId | null;
  readonly channel: NotificationChannel;
  readonly attemptNumber: number;
  readonly typeKey: string;
  readonly subject: string;
  readonly body: string;
  readonly actionUrl: string | null;
  /** Provider-safe target (email address, phone, device token, webhook URL). */
  readonly target: string;
  /** Locale (BCP-47). */
  readonly locale: string;
  /** Rendered template variables — already redacted. */
  readonly variables: Readonly<Record<string, string>>;
  /** Correlation id for tracing across RPC → provider → callback. */
  readonly correlationId: EntityId | null;
}

/**
 * Result of a single provider send call.
 *
 * ACCEPTED → provider queued the message; final delivery is asynchronous.
 * DELIVERED → provider reports terminal success synchronously (in-app, some SMS).
 * FAILED_RETRYABLE → transient error; delivery service will schedule retry.
 * FAILED_PERMANENT → non-retryable (bad address, blocked); mark FAILED.
 * SUPPRESSED → provider explicitly refused (recipient opt-out at gateway level).
 * TIMED_OUT → provider did not respond before deadline.
 * CANCELLED → abort signal fired before or during the call.
 */
export type NotificationProviderOutcome =
  | "ACCEPTED"
  | "DELIVERED"
  | "FAILED_RETRYABLE"
  | "FAILED_PERMANENT"
  | "SUPPRESSED"
  | "TIMED_OUT"
  | "CANCELLED";

export interface NotificationProviderResult {
  readonly outcome: NotificationProviderOutcome;
  /** Stable code from the provider ("smtp.220", "twilio.30003", etc.). */
  readonly providerCode: string | null;
  /** External message id when available (Message-ID, sid, requestId). */
  readonly providerMessageId: string | null;
  /** Non-sensitive error code (never a stack trace). */
  readonly errorCode: string | null;
  /** Human-readable, redacted error summary (≤ 500 chars). */
  readonly errorMessage: string | null;
  /** Wall-clock ms spent inside the provider send call. */
  readonly durationMs: number;
  /**
   * When the provider explicitly asks the delivery service to retry after a
   * fixed backoff (Retry-After / rate-limit hints). Ignored unless
   * outcome === "FAILED_RETRYABLE".
   */
  readonly retryAfterSeconds?: number;
}

export interface NotificationProviderSendOptions {
  /** Hard timeout for the provider send call. */
  readonly timeoutMs: number;
  /** Abort signal from the delivery service (lease expiry, worker drain). */
  readonly signal: AbortSignal;
}

/**
 * Provider contract. Implementations MUST NOT throw for expected outcomes —
 * always return a `NotificationProviderResult`. Unexpected exceptions bubble
 * up to the delivery service, which maps them to FAILED_RETRYABLE and records
 * the attempt via the trusted RPC.
 */
export interface NotificationProvider {
  readonly channel: NotificationChannel;
  /** Stable identifier for logging/metrics; MUST be unique per registry. */
  readonly providerCode: string;
  send(
    dispatch: NotificationDispatch,
    options: NotificationProviderSendOptions,
  ): Promise<NotificationProviderResult>;
}

/**
 * Helper to freeze provider results before returning them.
 */
export function freezeProviderResult(r: NotificationProviderResult): NotificationProviderResult {
  return Object.freeze({ ...r });
}
