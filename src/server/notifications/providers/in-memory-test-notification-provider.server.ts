// ============================================================================
// BE-1.7 Turn B4b — In-memory test provider (SERVER-ONLY).
//
// TEST-ONLY. Guards at construction time against use outside NODE_ENV=test.
// Deterministic outcomes controlled by test scripts; records every send call
// for assertions. Never performs network I/O.
// ============================================================================

import type { NotificationChannel } from "@/domain/entities/notification";
import type {
  NotificationDispatch,
  NotificationProvider,
  NotificationProviderOutcome,
  NotificationProviderResult,
  NotificationProviderSendOptions,
} from "./notification-provider.server";
import { freezeProviderResult } from "./notification-provider.server";

export interface InMemoryProviderScript {
  readonly outcome: NotificationProviderOutcome;
  readonly providerCode?: string;
  readonly providerMessageId?: string;
  readonly errorCode?: string;
  readonly errorMessage?: string;
  readonly durationMs?: number;
  readonly retryAfterSeconds?: number;
  /** When set, the provider waits this many ms (via signal-aware sleep) before returning. */
  readonly delayMs?: number;
}

export interface InMemoryProviderCall {
  readonly dispatch: NotificationDispatch;
  readonly options: NotificationProviderSendOptions;
  readonly result: NotificationProviderResult;
  readonly at: string;
}

const DEFAULT_SCRIPT: InMemoryProviderScript = Object.freeze({
  outcome: "DELIVERED",
  providerCode: "in_memory.ok",
});

function assertTestEnv(): void {
  const env = typeof process !== "undefined" ? process.env?.NODE_ENV : undefined;
  if (env !== "test") {
    throw new Error("InMemoryTestNotificationProvider may only be constructed when NODE_ENV=test");
  }
}

export class InMemoryTestNotificationProvider implements NotificationProvider {
  readonly providerCode: string;
  private readonly scripts: InMemoryProviderScript[] = [];
  private readonly _calls: InMemoryProviderCall[] = [];

  constructor(
    readonly channel: NotificationChannel,
    providerCode: string = `in_memory.${channel.toLowerCase()}`,
  ) {
    assertTestEnv();
    this.providerCode = providerCode;
  }

  /** Push a scripted response; consumed in FIFO order. Falls back to DEFAULT_SCRIPT when empty. */
  script(next: InMemoryProviderScript): void {
    this.scripts.push(Object.freeze({ ...next }));
  }

  scriptMany(nexts: readonly InMemoryProviderScript[]): void {
    nexts.forEach((n) => this.script(n));
  }

  calls(): readonly InMemoryProviderCall[] {
    return this._calls.slice();
  }

  reset(): void {
    this.scripts.length = 0;
    this._calls.length = 0;
  }

  async send(
    dispatch: NotificationDispatch,
    options: NotificationProviderSendOptions,
  ): Promise<NotificationProviderResult> {
    const script = this.scripts.shift() ?? DEFAULT_SCRIPT;
    const startedAt = Date.now();

    if (options.signal.aborted) {
      return this.record(dispatch, options, {
        outcome: "CANCELLED",
        providerCode: this.providerCode,
        providerMessageId: null,
        errorCode: "aborted",
        errorMessage: "Aborted before send",
        durationMs: 0,
      });
    }

    if (script.delayMs && script.delayMs > 0) {
      const aborted = await sleepOrAbort(script.delayMs, options.signal);
      if (aborted) {
        return this.record(dispatch, options, {
          outcome: "CANCELLED",
          providerCode: this.providerCode,
          providerMessageId: null,
          errorCode: "aborted",
          errorMessage: "Aborted during send",
          durationMs: Date.now() - startedAt,
        });
      }
    }

    const result: NotificationProviderResult = {
      outcome: script.outcome,
      providerCode: script.providerCode ?? this.providerCode,
      providerMessageId: script.providerMessageId ?? null,
      errorCode: script.errorCode ?? null,
      errorMessage: script.errorMessage ?? null,
      durationMs: script.durationMs ?? Date.now() - startedAt,
      ...(script.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: script.retryAfterSeconds }
        : {}),
    };
    return this.record(dispatch, options, result);
  }

  private record(
    dispatch: NotificationDispatch,
    options: NotificationProviderSendOptions,
    result: NotificationProviderResult,
  ): NotificationProviderResult {
    const frozen = freezeProviderResult(result);
    this._calls.push(
      Object.freeze({
        dispatch,
        options,
        result: frozen,
        at: new Date().toISOString(),
      }),
    );
    return frozen;
  }
}

function sleepOrAbort(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(false);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(true);
    };
    if (signal.aborted) {
      clearTimeout(timer);
      resolve(true);
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
