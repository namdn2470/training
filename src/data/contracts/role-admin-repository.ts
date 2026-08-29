/**
 * Repository contract for role/permission admin operations.
 * Contains no Supabase / PostgREST / framework types.
 * On failure, adapters throw the raw backend error so the caller preserves
 * permission_denied / role_code_exists / system_role_immutable / role_in_use
 * messages verbatim.
 */

export type RoleAdminRoleType = "SYSTEM" | "TENANT" | "FACILITY" | "DEPARTMENT";
export type RoleAdminScopeType = "GLOBAL" | "TENANT" | "FACILITY" | "DEPARTMENT";
export type RoleAdminStatus = "ACTIVE" | "INACTIVE";

export interface RoleAdminRoleRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly role_type: string;
  readonly scope_type: string;
  readonly is_system: boolean;
  readonly status: string;
  readonly tenant_id: string | null;
}

export interface RoleAdminPermissionRecord {
  readonly id: string;
  readonly code: string;
  readonly module: string;
  readonly resource: string;
  readonly action: string;
  readonly risk_level: string;
  readonly description: string | null;
}

export interface RoleAdminRolePermissionRecord {
  readonly role_id: string;
  readonly permission_id: string;
}

export interface RoleAdminRolePermissionMatrixRow {
  readonly role_id: string;
  readonly roles: { readonly code: string; readonly name: string } | null;
  readonly permissions: { readonly code: string } | null;
}

export interface RoleAdminTenantRecord {
  readonly id: string;
  readonly name: string;
  readonly code: string;
}

export interface RoleAdminRoleAssignmentCountRecord {
  readonly role_id: string;
}

export interface RoleAdminCreateInput {
  readonly tenantId: string;
  readonly code: string;
  readonly name: string;
  readonly description: string | null;
  readonly roleType: RoleAdminRoleType;
  readonly scopeType: RoleAdminScopeType;
}

export interface RoleAdminUpdateInput {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly status: RoleAdminStatus;
}

export interface RoleAdminSetPermissionsInput {
  readonly roleId: string;
  readonly permissionIds: readonly string[];
}

export interface RoleAdminRepository {
  listRoles(): Promise<RoleAdminRoleRecord[]>;
  listPermissions(): Promise<RoleAdminPermissionRecord[]>;
  listRolePermissions(): Promise<RoleAdminRolePermissionRecord[]>;
  listRolePermissionMatrix(): Promise<RoleAdminRolePermissionMatrixRow[]>;
  listTenants(): Promise<RoleAdminTenantRecord[]>;
  listActiveAssignments(): Promise<RoleAdminRoleAssignmentCountRecord[]>;
  createRole(input: RoleAdminCreateInput): Promise<{ id: string | null }>;
  updateRole(input: RoleAdminUpdateInput): Promise<{ id: string | null }>;
  deleteRole(id: string): Promise<void>;
  setRolePermissions(input: RoleAdminSetPermissionsInput): Promise<number>;
}
