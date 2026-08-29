import type { Result } from "@/application/common";
import type { CurrentAccessContext, RoleAssignment, UserProfile } from "@/domain";
import type { HasPermissionInput } from "@/application/dto/identity-access";
import type { IdentityAccessRepository } from "@/data/contracts";

/**
 * Application-level identity access service. Thin wrapper over the repository —
 * kept separate so business rules (e.g., audit hooks, denial reason mapping)
 * can be added without touching adapters or hooks.
 */
export class IdentityAccessService {
  constructor(private readonly repo: IdentityAccessRepository) {}

  getCurrentProfile(): Promise<Result<UserProfile | null>> {
    return this.repo.getCurrentProfile();
  }
  getCurrentAccessContext(): Promise<Result<CurrentAccessContext>> {
    return this.repo.getCurrentAccessContext();
  }
  hasPermission(input: HasPermissionInput): Promise<Result<boolean>> {
    return this.repo.hasPermission(input);
  }
  listMyRoleAssignments(): Promise<Result<readonly RoleAssignment[]>> {
    return this.repo.listMyRoleAssignments();
  }
}
