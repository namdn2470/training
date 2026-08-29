/**
 * Repository contract for privileged identity/admin operations. Contains
 * no Supabase / PostgREST / framework types. Methods throw the raw backend
 * error on failure so the caller can preserve original error code/message
 * (RLS / permission-denied text must not be swallowed into a generic error).
 */

export type UserProfileStatusInput = "ACTIVE" | "SUSPENDED" | "INACTIVE";
export type PermissionScopeInput = "GLOBAL" | "TENANT" | "FACILITY" | "DEPARTMENT";

export interface AdminUpdateUserProfileInput {
  readonly profileId: string;
  readonly displayName: string;
  readonly fullName: string | null;
  readonly jobTitle: string | null;
  readonly phone: string | null;
  readonly expectedVersion: number;
}

export interface AdminSetUserProfileStatusInput {
  readonly profileId: string;
  readonly status: UserProfileStatusInput;
  readonly expectedVersion: number;
}

export interface GrantUserRoleAssignmentInput {
  readonly targetUserId: string;
  readonly roleCode: string;
  readonly scopeType: PermissionScopeInput;
  readonly tenantId: string | null;
  readonly facilityId: string | null;
  readonly departmentId: string | null;
  readonly grantReason: string | null;
}

export interface RevokeUserRoleAssignmentInput {
  readonly assignmentId: string;
  readonly expectedVersion: number;
}

export interface AdminUserProfileRecord {
  readonly id: string;
  readonly auth_user_id: string;
  readonly employee_code: string | null;
  readonly display_name: string;
  readonly full_name: string | null;
  readonly email_normalized: string | null;
  readonly phone: string | null;
  readonly job_title: string | null;
  readonly status: UserProfileStatusInput;
  readonly row_version: number;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface AdminRoleAssignmentRecord {
  readonly id: string;
  readonly user_id: string;
  readonly role_id: string;
  readonly scope_type: string;
  readonly status: string;
  readonly role_code: string;
  readonly role_name: string;
}

export interface AdminRoleRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly role_type: string;
  readonly scope_type: string;
  readonly status: string;
}

export interface UserProfileLookupRecord {
  readonly auth_user_id: string;
  readonly display_name: string;
  readonly full_name: string | null;
  readonly email_normalized: string | null;
}

export interface IdentityAdminRepository {
  listUserProfiles(): Promise<AdminUserProfileRecord[]>;
  listProfilesByAuthUserIds(authUserIds: readonly string[]): Promise<UserProfileLookupRecord[]>;
  listAssignmentsForUsers(authUserIds: readonly string[]): Promise<AdminRoleAssignmentRecord[]>;
  listActiveRoles(): Promise<AdminRoleRecord[]>;
  getAssignmentRowVersion(assignmentId: string): Promise<number>;
  updateUserProfile(input: AdminUpdateUserProfileInput): Promise<unknown>;
  setUserProfileStatus(input: AdminSetUserProfileStatusInput): Promise<unknown>;
  grantRoleAssignment(input: GrantUserRoleAssignmentInput): Promise<unknown>;
  revokeRoleAssignment(input: RevokeUserRoleAssignmentInput): Promise<void>;
}
