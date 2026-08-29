import type {
  BackgroundJobHandler,
  BackgroundHandlerContext,
  BackgroundHandlerResult,
} from "../job-handler-registry";

export const platformAuditVerifyHandler: BackgroundJobHandler = {
  jobKey: "platform.audit.verify.v1",
  jobVersion: 1,
  async execute(_ctx: BackgroundHandlerContext): Promise<BackgroundHandlerResult> {
    return { outcome: "SUCCEEDED", resultSummary: { deferred: true } };
  },
};
