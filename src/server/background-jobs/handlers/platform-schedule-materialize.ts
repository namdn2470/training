import type {
  BackgroundJobHandler,
  BackgroundHandlerContext,
  BackgroundHandlerResult,
} from "../job-handler-registry";

/** platform.schedule.materialize.v1 — invoked by the scheduler tick. */
export const platformScheduleMaterializeHandler: BackgroundJobHandler = {
  jobKey: "platform.schedule.materialize.v1",
  jobVersion: 1,
  async execute(_ctx: BackgroundHandlerContext): Promise<BackgroundHandlerResult> {
    return { outcome: "SUCCEEDED", resultSummary: { deferred: true } };
  },
};
