import type { Result } from "@/application/common";
import type { CurrentAccessContext, RoleAssignment, UserProfile } from "@/domain";
import type { HasPermissionInput } from "@/application/dto/identity-access";

/**
 * Read-only self-context repository. All queries resolve the caller from the
 * authenticated session (`auth.uid()` server-side); callers MUST NOT pass an
 * arbitrary user id — it is not trusted.
 */
export interface IdentityAccessRepository {
  getCurrentProfile(): Promise<Result<UserProfile | null>>;
  getCurrentAccessContext(): Promise<Result<CurrentAccessContext>>;
  hasPermission(input: HasPermissionInput): Promise<Result<boolean>>;
  listMyRoleAssignments(): Promise<Result<readonly RoleAssignment[]>>;
}
