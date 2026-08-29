import type {
  AdminRoleAssignmentRecord,
  AdminRoleRecord,
  AdminSetUserProfileStatusInput,
  AdminUpdateUserProfileInput,
  AdminUserProfileRecord,
  GrantUserRoleAssignmentInput,
  IdentityAdminRepository,
  RevokeUserRoleAssignmentInput,
} from "@/data/contracts/identity-admin-repository";

export interface MockIdentityAdminOptions {
  /** When set, all methods throw this error to simulate permission/RLS failures. */
  readonly throwError?: Error;
  readonly userProfiles?: AdminUserProfileRecord[];
  readonly assignments?: AdminRoleAssignmentRecord[];
  readonly roles?: AdminRoleRecord[];
  readonly assignmentVersions?: Record<string, number>;
  readonly onUpdateUserProfile?: (input: AdminUpdateUserProfileInput) => unknown;
  readonly onSetUserProfileStatus?: (input: AdminSetUserProfileStatusInput) => unknown;
  readonly onGrantRoleAssignment?: (input: GrantUserRoleAssignmentInput) => unknown;
  readonly onRevokeRoleAssignment?: (input: RevokeUserRoleAssignmentInput) => void;
}

export interface MockIdentityAdminRepository extends IdentityAdminRepository {
  readonly calls: {
    listUserProfiles: number;
    listAssignmentsForUsers: string[][];
    listActiveRoles: number;
    getAssignmentRowVersion: string[];
    updateUserProfile: AdminUpdateUserProfileInput[];
    setUserProfileStatus: AdminSetUserProfileStatusInput[];
    grantRoleAssignment: GrantUserRoleAssignmentInput[];
    revokeRoleAssignment: RevokeUserRoleAssignmentInput[];
  };
}

export function createMockIdentityAdminRepository(
  options: MockIdentityAdminOptions = {},
): MockIdentityAdminRepository {
  const calls = {
    listUserProfiles: 0,
    listAssignmentsForUsers: [] as string[][],
    listActiveRoles: 0,
    getAssignmentRowVersion: [] as string[],
    updateUserProfile: [] as AdminUpdateUserProfileInput[],
    setUserProfileStatus: [] as AdminSetUserProfileStatusInput[],
    grantRoleAssignment: [] as GrantUserRoleAssignmentInput[],
    revokeRoleAssignment: [] as RevokeUserRoleAssignmentInput[],
  };
  const maybeThrow = () => {
    if (options.throwError) throw options.throwError;
  };
  return {
    calls,
    async listUserProfiles() {
      calls.listUserProfiles += 1;
      maybeThrow();
      return options.userProfiles ?? [];
    },
    async listAssignmentsForUsers(ids) {
      calls.listAssignmentsForUsers.push([...ids]);
      maybeThrow();
      const set = new Set(ids);
      return (options.assignments ?? []).filter((a) => set.has(a.user_id));
    },
    async listProfilesByAuthUserIds(ids) {
      maybeThrow();
      const set = new Set(ids);
      return (options.userProfiles ?? [])
        .filter((p) => set.has(p.auth_user_id))
        .map((p) => ({
          auth_user_id: p.auth_user_id,
          display_name: p.display_name,
          full_name: p.full_name,
          email_normalized: p.email_normalized,
        }));
    },
    async listActiveRoles() {
      calls.listActiveRoles += 1;
      maybeThrow();
      return options.roles ?? [];
    },
    async getAssignmentRowVersion(assignmentId) {
      calls.getAssignmentRowVersion.push(assignmentId);
      maybeThrow();
      return options.assignmentVersions?.[assignmentId] ?? 1;
    },
    async updateUserProfile(input) {
      calls.updateUserProfile.push(input);
      maybeThrow();
      return options.onUpdateUserProfile ? options.onUpdateUserProfile(input) : { ok: true };
    },
    async setUserProfileStatus(input) {
      calls.setUserProfileStatus.push(input);
      maybeThrow();
      return options.onSetUserProfileStatus ? options.onSetUserProfileStatus(input) : { ok: true };
    },
    async grantRoleAssignment(input) {
      calls.grantRoleAssignment.push(input);
      maybeThrow();
      return options.onGrantRoleAssignment
        ? options.onGrantRoleAssignment(input)
        : "mock-assignment-id";
    },
    async revokeRoleAssignment(input) {
      calls.revokeRoleAssignment.push(input);
      maybeThrow();
      options.onRevokeRoleAssignment?.(input);
    },
  };
}
