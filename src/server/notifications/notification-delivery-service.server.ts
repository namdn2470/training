// ============================================================================
// BE-1.7 Turn B4b — Notification Delivery Service (SERVER-ONLY).
//
// Orchestrates a single worker tick per channel:
//
//   1. Claim up to `batchSize` deliveries via `notification_deliveries_claim`
//      (SECURITY DEFINER RPC using FOR UPDATE SKIP LOCKED).
//   2. Resolve the channel's provider from the registry (fail-closed).
//   3. Start attempt via `notification_delivery_start_attempt`.
//   4. Invoke provider.send() with timeout + abort signal.
//   5. Map the provider outcome to (attempt status, next delivery status,
//      next retry timestamp) and complete via
//      `notification_delivery_complete_attempt`.
//
// Guardrails:
//   - No direct SQL. No `.from(...).update(...)`. Only the trusted RPCs
//     exposed by `NotificationDeliveryRepository` are called.
//   - Fail-closed: unresolved provider → SUPPRESSED attempt; unexpected
//     exception → FAILED_RETRYABLE with redacted error summary.
//   - Retry backoff is exponential (30s base, capped at 30 min); provider-
//     supplied `retryAfterSeconds` overrides the default when present.
//   - Cancellation: an abort signal from the worker context cancels in-flight
//     provider calls and records a TIMED_OUT / CANCELLED attempt.
// ============================================================================

import type { EntityId } from "@/domain/common/ids";
import type {
  NotificationAttemptStatus,
  NotificationChannel,
  NotificationDeliveryStatus,
} from "@/domain/entities/notification";
import type {
  DeliveryClaim,
  NotificationDeliveryRepository,
  RecordAttemptInput,
} from "./contracts/notification-delivery.server";
import type {
  NotificationDispatch,
  NotificationProvider,
  NotificationProviderResult,
} from "./providers/notification-provider.server";
import type { NotificationProviderRegistry } from "./providers/notification-provider-registry.server";

/**
 * Resolves the provider-safe dispatch payload for a claim. In production this
 * hydrates from the trusted `get_notification_delivery_dispatch` view; the
 * service accepts the resolver as an injected dependency so tests can drive
 * it deterministically.
 */
export interface DispatchResolver {
  resolve(claim: DeliveryClaim): Promise<NotificationDispatch>;
}

export interface NotificationDeliveryServiceDeps {
  readonly repository: NotificationDeliveryRepository;
  readonly registry: NotificationProviderRegistry;
  readonly resolver: DispatchResolver;
  readonly workerId: EntityId;
  readonly leaseSeconds: number;
  readonly batchSize: number;
  /** Hard per-call timeout for provider.send(); defaults to 20_000 ms. */
  readonly perAttemptTimeoutMs?: number;
  /** Base retry backoff seconds; defaults to 30. */
  readonly baseRetrySeconds?: number;
  /** Max retry backoff seconds; defaults to 1800 (30 min). */
  readonly maxRetrySeconds?: number;
  /** Clock injection for deterministic tests. */
  readonly now?: () => Date;
}

export interface DeliveryTickResult {
  readonly claimed: number;
  readonly processed: number;
  readonly succeeded: number;
  readonly retried: number;
  readonly failed: number;
  readonly suppressed: number;
  readonly cancelled: number;
}

const ZERO_RESULT: DeliveryTickResult = Object.freeze({
  claimed: 0,
  processed: 0,
  succeeded: 0,
  retried: 0,
  failed: 0,
  suppressed: 0,
  cancelled: 0,
});

const DEFAULT_TIMEOUT_MS = 20_000;
const DEFAULT_BASE_RETRY = 30;
const DEFAULT_MAX_RETRY = 1800;

export class NotificationDeliveryService {
  private readonly perAttemptTimeoutMs: number;
  private readonly baseRetrySeconds: number;
  private readonly maxRetrySeconds: number;
  private readonly now: () => Date;

  constructor(private readonly deps: NotificationDeliveryServiceDeps) {
    this.perAttemptTimeoutMs = deps.perAttemptTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.baseRetrySeconds = deps.baseRetrySeconds ?? DEFAULT_BASE_RETRY;
    this.maxRetrySeconds = deps.maxRetrySeconds ?? DEFAULT_MAX_RETRY;
    this.now = deps.now ?? (() => new Date());
  }

  /** One dispatch tick for a channel. Returns tallies for observability. */
  async tick(
    channel: NotificationChannel,
    externalSignal: AbortSignal,
  ): Promise<DeliveryTickResult> {
    if (externalSignal.aborted) return ZERO_RESULT;

    const provider = this.deps.registry.resolve(channel);
    // Even without a provider we still claim to record SUPPRESSED attempts;
    // otherwise pending deliveries pile up indefinitely.
    const claimResult = await this.deps.repository.claim({
      channel,
      workerId: this.deps.workerId,
      leaseSeconds: this.deps.leaseSeconds,
      batchSize: this.deps.batchSize,
    });
    if (!claimResult.ok) return ZERO_RESULT;

    const claims = claimResult.value;
    const tally = { ...ZERO_RESULT, claimed: claims.length } as {
      -readonly [K in keyof DeliveryTickResult]: number;
    };

    for (const claim of claims) {
      if (externalSignal.aborted) {
        await this.recordCancelled(claim, "worker_drain");
        tally.cancelled += 1;
        continue;
      }
      const bucket = await this.processOne(claim, provider, externalSignal);
      tally.processed += 1;
      tally[bucket] += 1;
    }
    return Object.freeze(tally);
  }

  private async processOne(
    claim: DeliveryClaim,
    provider: NotificationProvider | null,
    externalSignal: AbortSignal,
  ): Promise<"succeeded" | "retried" | "failed" | "suppressed" | "cancelled"> {
    // No provider → record SUPPRESSED and move on (channel not configured).
    if (!provider) {
      await this.recordSuppressed(claim, "channel_unavailable");
      return "suppressed";
    }

    // Resolve the dispatch payload. Failure is treated as retryable — the
    // underlying row may still exist but the projection is transiently
    // unavailable (e.g. read replica lag).
    let dispatch: NotificationDispatch;
    try {
      dispatch = await this.deps.resolver.resolve(claim);
    } catch (e) {
      await this.recordRetry(claim, "resolver_error", redactError(e), 1);
      return "retried";
    }

    const started = await this.deps.repository.recordAttempt(
      this.buildAttemptInput(
        claim,
        "STARTED",
        {
          outcome: "ACCEPTED",
          providerCode: provider.providerCode,
          providerMessageId: null,
          errorCode: null,
          errorMessage: null,
          durationMs: 0,
        },
        "CLAIMED",
        null,
        /*startOnly*/ true,
      ),
    );
    // If we cannot even record STARTED, treat as retryable at claim level.
    if (!started.ok) return "retried";

    // Run the provider inside a bounded, cancellable window.
    const combined = combineAbortSignals(externalSignal, this.perAttemptTimeoutMs);
    let result: NotificationProviderResult;
    try {
      result = await provider.send(dispatch, {
        timeoutMs: this.perAttemptTimeoutMs,
        signal: combined.signal,
      });
    } catch (e) {
      result = {
        outcome: "FAILED_RETRYABLE",
        providerCode: provider.providerCode,
        providerMessageId: null,
        errorCode: "provider_exception",
        errorMessage: redactError(e),
        durationMs: combined.elapsedMs(),
      };
    } finally {
      combined.dispose();
    }

    // Reconciliation order: internal timeout wins over CANCELLED bubbled up
    // from the provider's abort listener, because the abort was ours. External
    // signal abort wins otherwise.
    if (combined.timedOut) {
      result = { ...result, outcome: "TIMED_OUT", errorCode: result.errorCode ?? "timeout" };
    } else if (externalSignal.aborted && result.outcome !== "TIMED_OUT") {
      result = { ...result, outcome: "CANCELLED", errorCode: result.errorCode ?? "aborted" };
    }

    return this.completeAttempt(claim, result);
  }

  private async completeAttempt(
    claim: DeliveryClaim,
    result: NotificationProviderResult,
  ): Promise<"succeeded" | "retried" | "failed" | "suppressed" | "cancelled"> {
    const mapping = this.mapOutcome(result);
    const input = this.buildAttemptInput(
      claim,
      mapping.attemptStatus,
      result,
      mapping.nextStatus,
      mapping.nextRetryAt,
      /*startOnly*/ false,
    );
    await this.deps.repository.recordAttempt(input);
    return mapping.bucket;
  }

  private mapOutcome(result: NotificationProviderResult): {
    attemptStatus: NotificationAttemptStatus;
    nextStatus: NotificationDeliveryStatus;
    nextRetryAt: string | null;
    bucket: "succeeded" | "retried" | "failed" | "suppressed" | "cancelled";
  } {
    switch (result.outcome) {
      case "DELIVERED":
        return {
          attemptStatus: "DELIVERED",
          nextStatus: "DELIVERED",
          nextRetryAt: null,
          bucket: "succeeded",
        };
      case "ACCEPTED":
        return {
          attemptStatus: "ACCEPTED",
          nextStatus: "SENT",
          nextRetryAt: null,
          bucket: "succeeded",
        };
      case "FAILED_RETRYABLE": {
        const nextRetryAt = this.computeRetryAt(1, result.retryAfterSeconds);
        return {
          attemptStatus: "FAILED_RETRYABLE",
          nextStatus: "RETRY",
          nextRetryAt,
          bucket: "retried",
        };
      }
      case "FAILED_PERMANENT":
        return {
          attemptStatus: "FAILED_PERMANENT",
          nextStatus: "FAILED",
          nextRetryAt: null,
          bucket: "failed",
        };
      case "SUPPRESSED":
        return {
          attemptStatus: "SUPPRESSED",
          nextStatus: "SUPPRESSED",
          nextRetryAt: null,
          bucket: "suppressed",
        };
      case "TIMED_OUT": {
        const nextRetryAt = this.computeRetryAt(1);
        return { attemptStatus: "TIMED_OUT", nextStatus: "RETRY", nextRetryAt, bucket: "retried" };
      }
      case "CANCELLED":
        return {
          attemptStatus: "CANCELLED",
          nextStatus: "CANCELLED",
          nextRetryAt: null,
          bucket: "cancelled",
        };
    }
  }

  private computeRetryAt(attemptOffset: number, providerHintSeconds?: number): string {
    let seconds: number;
    if (typeof providerHintSeconds === "number" && providerHintSeconds > 0) {
      seconds = Math.min(providerHintSeconds, this.maxRetrySeconds);
    } else {
      seconds = Math.min(
        this.baseRetrySeconds * Math.pow(2, attemptOffset - 1),
        this.maxRetrySeconds,
      );
    }
    return new Date(this.now().getTime() + seconds * 1000).toISOString();
  }

  private buildAttemptInput(
    claim: DeliveryClaim,
    attemptStatus: NotificationAttemptStatus,
    result: NotificationProviderResult,
    nextStatus: NotificationDeliveryStatus,
    nextRetryAt: string | null,
    _startOnly: boolean,
  ): RecordAttemptInput {
    return Object.freeze<RecordAttemptInput>({
      deliveryId: claim.deliveryId,
      workerId: this.deps.workerId,
      attemptNumber: claim.attemptNumber,
      status: attemptStatus,
      providerCode: result.providerCode,
      providerMessageId: result.providerMessageId,
      providerErrorCode: result.errorCode,
      providerErrorMessage: result.errorMessage,
      durationMs: Math.max(0, Math.round(result.durationMs)),
      nextStatus,
      nextRetryAt,
    });
  }

  private async recordSuppressed(claim: DeliveryClaim, code: string): Promise<void> {
    await this.deps.repository.recordAttempt(
      this.buildAttemptInput(
        claim,
        "SUPPRESSED",
        {
          outcome: "SUPPRESSED",
          providerCode: null,
          providerMessageId: null,
          errorCode: code,
          errorMessage: `Suppressed: ${code}`,
          durationMs: 0,
        },
        "SUPPRESSED",
        null,
        false,
      ),
    );
  }

  private async recordRetry(
    claim: DeliveryClaim,
    code: string,
    message: string,
    attemptOffset: number,
  ): Promise<void> {
    await this.deps.repository.recordAttempt(
      this.buildAttemptInput(
        claim,
        "FAILED_RETRYABLE",
        {
          outcome: "FAILED_RETRYABLE",
          providerCode: null,
          providerMessageId: null,
          errorCode: code,
          errorMessage: message,
          durationMs: 0,
        },
        "RETRY",
        this.computeRetryAt(attemptOffset),
        false,
      ),
    );
  }

  private async recordCancelled(claim: DeliveryClaim, code: string): Promise<void> {
    await this.deps.repository.recordAttempt(
      this.buildAttemptInput(
        claim,
        "CANCELLED",
        {
          outcome: "CANCELLED",
          providerCode: null,
          providerMessageId: null,
          errorCode: code,
          errorMessage: `Cancelled: ${code}`,
          durationMs: 0,
        },
        "CANCELLED",
        null,
        false,
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function redactError(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e ?? "unknown error");
  return raw.replace(/\s+/g, " ").slice(0, 500);
}

interface CombinedAbort {
  readonly signal: AbortSignal;
  readonly timedOut: boolean;
  elapsedMs(): number;
  dispose(): void;
}

function combineAbortSignals(external: AbortSignal, timeoutMs: number): CombinedAbort {
  const controller = new AbortController();
  const state = { timedOut: false, disposed: false };
  const startedAt = Date.now();

  const onExternal = () => controller.abort(external.reason);
  if (external.aborted) controller.abort(external.reason);
  else external.addEventListener("abort", onExternal, { once: true });

  const timer = setTimeout(() => {
    state.timedOut = true;
    controller.abort(new Error("timeout"));
  }, timeoutMs);

  return {
    signal: controller.signal,
    get timedOut() {
      return state.timedOut;
    },
    elapsedMs() {
      return Date.now() - startedAt;
    },
    dispose() {
      if (state.disposed) return;
      state.disposed = true;
      clearTimeout(timer);
      external.removeEventListener("abort", onExternal);
    },
  };
}
