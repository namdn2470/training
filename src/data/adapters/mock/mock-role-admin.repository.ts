import type {
  RoleAdminCreateInput,
  RoleAdminPermissionRecord,
  RoleAdminRepository,
  RoleAdminRoleAssignmentCountRecord,
  RoleAdminRolePermissionRecord,
  RoleAdminRoleRecord,
  RoleAdminSetPermissionsInput,
  RoleAdminTenantRecord,
  RoleAdminUpdateInput,
} from "@/data/contracts/role-admin-repository";

export interface MockRoleAdminOptions {
  readonly throwError?: Error;
  readonly roles?: RoleAdminRoleRecord[];
  readonly permissions?: RoleAdminPermissionRecord[];
  readonly rolePermissions?: RoleAdminRolePermissionRecord[];
  readonly tenants?: RoleAdminTenantRecord[];
  readonly activeAssignments?: RoleAdminRoleAssignmentCountRecord[];
  readonly onCreateRole?: (input: RoleAdminCreateInput) => { id: string | null };
  readonly onUpdateRole?: (input: RoleAdminUpdateInput) => { id: string | null };
  readonly onDeleteRole?: (id: string) => void;
  readonly onSetRolePermissions?: (input: RoleAdminSetPermissionsInput) => number;
}

export interface MockRoleAdminRepository extends RoleAdminRepository {
  readonly calls: {
    listRoles: number;
    listPermissions: number;
    listRolePermissions: number;
    listTenants: number;
    listActiveAssignments: number;
    createRole: RoleAdminCreateInput[];
    updateRole: RoleAdminUpdateInput[];
    deleteRole: string[];
    setRolePermissions: RoleAdminSetPermissionsInput[];
  };
}

export function createMockRoleAdminRepository(
  options: MockRoleAdminOptions = {},
): MockRoleAdminRepository {
  const calls: MockRoleAdminRepository["calls"] = {
    listRoles: 0,
    listPermissions: 0,
    listRolePermissions: 0,
    listTenants: 0,
    listActiveAssignments: 0,
    createRole: [],
    updateRole: [],
    deleteRole: [],
    setRolePermissions: [],
  };
  const t = () => {
    if (options.throwError) throw options.throwError;
  };
  return {
    calls,
    async listRoles() {
      t();
      calls.listRoles++;
      return options.roles ?? [];
    },
    async listPermissions() {
      t();
      calls.listPermissions++;
      return options.permissions ?? [];
    },
    async listRolePermissions() {
      t();
      calls.listRolePermissions++;
      return options.rolePermissions ?? [];
    },
    async listRolePermissionMatrix() {
      t();
      return [];
    },
    async listTenants() {
      t();
      calls.listTenants++;
      return options.tenants ?? [];
    },
    async listActiveAssignments() {
      t();
      calls.listActiveAssignments++;
      return options.activeAssignments ?? [];
    },
    async createRole(input) {
      t();
      calls.createRole.push(input);
      return options.onCreateRole?.(input) ?? { id: null };
    },
    async updateRole(input) {
      t();
      calls.updateRole.push(input);
      return options.onUpdateRole?.(input) ?? { id: input.id };
    },
    async deleteRole(id) {
      t();
      calls.deleteRole.push(id);
      options.onDeleteRole?.(id);
    },
    async setRolePermissions(input) {
      t();
      calls.setRolePermissions.push(input);
      return options.onSetRolePermissions?.(input) ?? input.permissionIds.length;
    },
  };
}
