import { ok, type Result } from "@/application/common";
import {
  EMPTY_ACCESS_CONTEXT,
  type CurrentAccessContext,
  type RoleAssignment,
  type UserProfile,
} from "@/domain";
import type { HasPermissionInput } from "@/application/dto/identity-access";
import type { IdentityAccessRepository } from "@/data/contracts";

/**
 * Deterministic mock adapter for development/test. Default-deny: unless a
 * fixture is explicitly registered, all reads return empty/false.
 */
export interface MockIdentityAccessFixture {
  profile: UserProfile;
  roleCodes: readonly string[];
  permissionCodes: readonly string[];
  assignments: readonly RoleAssignment[];
}

export function createMockIdentityAccessRepository(
  fixture: MockIdentityAccessFixture | null = null,
): IdentityAccessRepository {
  return {
    async getCurrentProfile(): Promise<Result<UserProfile | null>> {
      return ok(fixture?.profile ?? null);
    },
    async getCurrentAccessContext(): Promise<Result<CurrentAccessContext>> {
      if (!fixture || fixture.profile.status !== "ACTIVE") return ok(EMPTY_ACCESS_CONTEXT);
      return ok({
        user: {
          id: fixture.profile.id,
          authUserId: fixture.profile.authUserId,
          displayName: fixture.profile.displayName,
          status: fixture.profile.status,
        },
        roleCodes: fixture.roleCodes,
        permissionCodes: fixture.permissionCodes,
        scopes: fixture.assignments
          .filter((a) => a.status === "ACTIVE")
          .map((a) => ({
            scopeType: a.scopeType,
            tenantId: a.tenantId,
            facilityId: a.facilityId,
            departmentId: a.departmentId,
          })),
      });
    },
    async hasPermission(input: HasPermissionInput): Promise<Result<boolean>> {
      if (!fixture) return ok(false);
      return ok(fixture.permissionCodes.includes(input.permissionCode));
    },
    async listMyRoleAssignments(): Promise<Result<readonly RoleAssignment[]>> {
      return ok(fixture?.assignments ?? []);
    },
  };
}
