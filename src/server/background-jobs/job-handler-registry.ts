/**
 * BE-1.6 — Worker runtime skeleton.
 * SERVER-ONLY module. Loaded via dynamic import inside server functions or edge workers.
 * DO NOT import from `src/data/adapters/**`, from client hooks, or from route files.
 */
import type { EntityId } from "@/domain/common/ids";

export type BackgroundHandlerResult =
  | { outcome: "SUCCEEDED"; resultSummary?: Record<string, unknown>; resultHash?: string | null }
  | {
      outcome: "FAILED_RETRYABLE";
      errorCode: string;
      errorSummary: string;
      retryAfterSeconds?: number;
    }
  | { outcome: "FAILED_PERMANENT"; errorCode: string; errorSummary: string };

export interface BackgroundHandlerContext {
  readonly jobId: EntityId;
  readonly jobKey: string;
  readonly jobVersion: number;
  readonly attemptNumber: number;
  readonly tenantId: EntityId | null;
  readonly correlationId: EntityId | null;
  readonly payload: Record<string, unknown>;
  readonly headers: Record<string, unknown>;
  readonly deadlineAt: string | null;
  readonly leaseVersion: number;
  reportProgress(percent: number, message?: string): Promise<void>;
  signal: AbortSignal;
}

export interface BackgroundJobHandler {
  readonly jobKey: string;
  readonly jobVersion: number;
  execute(ctx: BackgroundHandlerContext): Promise<BackgroundHandlerResult>;
}

export class BackgroundJobHandlerRegistry {
  private readonly handlers = new Map<string, BackgroundJobHandler>();

  register(handler: BackgroundJobHandler): void {
    const key = `${handler.jobKey}@${handler.jobVersion}`;
    if (this.handlers.has(key)) {
      throw new Error(`Duplicate background job handler for ${key}`);
    }
    this.handlers.set(key, handler);
  }

  get(jobKey: string, jobVersion: number): BackgroundJobHandler | null {
    return this.handlers.get(`${jobKey}@${jobVersion}`) ?? null;
  }

  keys(): readonly string[] {
    return Array.from(this.handlers.keys());
  }

  size(): number {
    return this.handlers.size;
  }
}

export function createBackgroundJobHandlerRegistry(): BackgroundJobHandlerRegistry {
  return new BackgroundJobHandlerRegistry();
}
