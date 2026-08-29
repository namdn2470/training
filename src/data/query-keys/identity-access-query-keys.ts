import type { QueryKey } from "./query-key-types";

const ROOT = "identity-access" as const;

export const identityAccessQueryKeys = {
  all: [ROOT] as const satisfies QueryKey,
  currentProfile: (authUserId: string | null): QueryKey =>
    [ROOT, "current-profile", authUserId ?? "anon"] as const,
  currentContext: (authUserId: string | null): QueryKey =>
    [ROOT, "current-context", authUserId ?? "anon"] as const,
  myAssignments: (authUserId: string | null): QueryKey =>
    [ROOT, "my-assignments", authUserId ?? "anon"] as const,
} as const;
