import type { PermissionScope } from "@/domain/entities/role";

export interface HasPermissionInput {
  permissionCode: string;
  scope?: {
    scopeType: PermissionScope;
    tenantId?: string | null;
    facilityId?: string | null;
    departmentId?: string | null;
  };
}
