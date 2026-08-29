export interface AdminTenantRow {
  id: string;
  code: string;
  name: string;
  short_name: string | null;
  status: string;
  default_locale: string;
  timezone: string;
  row_version: number;
  [key: string]: unknown;
}

export interface AdminFacilityRow {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  short_name: string | null;
  facility_type: string;
  status: string;
  province_code: string | null;
  phone: string | null;
  email: string | null;
  timezone: string;
  row_version: number;
  [key: string]: unknown;
}

export interface AdminDepartmentRow {
  id: string;
  tenant_id: string;
  facility_id: string;
  parent_department_id: string | null;
  code: string;
  name: string;
  short_name: string | null;
  department_type: string;
  status: string;
  sort_order: number;
  row_version: number;
  [key: string]: unknown;
}

export interface AdminMembershipRow {
  id: string;
  tenant_id: string;
  user_id: string;
  facility_id: string | null;
  department_id: string | null;
  membership_type: string;
  is_primary: boolean;
  status: string;
  valid_from: string | null;
  valid_to: string | null;
  [key: string]: unknown;
}

export interface AdminUpsertTenantInput {
  id?: string | null;
  code: string;
  name: string;
  short_name?: string | null;
  status?: string;
  default_locale?: string;
  timezone?: string;
}

export interface AdminUpsertFacilityInput {
  id?: string | null;
  tenant_id: string;
  code: string;
  name: string;
  short_name?: string | null;
  facility_type?: string;
  status?: string;
  province_code?: string | null;
  phone?: string | null;
  email?: string | null;
  timezone?: string;
}

export interface AdminUpsertDepartmentInput {
  id?: string | null;
  tenant_id: string;
  facility_id: string;
  code: string;
  name: string;
  short_name?: string | null;
  department_type?: string;
  status?: string;
  parent_department_id?: string | null;
  sort_order?: number;
}

export interface AdminUpsertMembershipInput {
  id?: string | null;
  tenant_id: string;
  user_id: string;
  facility_id?: string | null;
  department_id?: string | null;
  membership_type?: string;
  is_primary?: boolean;
  status?: string;
  valid_from?: string | null;
  valid_to?: string | null;
}

export interface AdminMembershipFilters {
  tenantId?: string | null;
  userId?: string | null;
}

export interface OrganizationAdminRepository {
  listTenants(): Promise<readonly AdminTenantRow[]>;
  listFacilities(tenantId: string | null): Promise<readonly AdminFacilityRow[]>;
  listDepartments(
    tenantId: string | null,
    facilityId: string | null,
  ): Promise<readonly AdminDepartmentRow[]>;
  listMemberships(filters: AdminMembershipFilters): Promise<readonly AdminMembershipRow[]>;

  upsertTenant(input: AdminUpsertTenantInput): Promise<unknown>;
  deleteTenant(id: string): Promise<void>;

  upsertFacility(input: AdminUpsertFacilityInput): Promise<unknown>;
  deleteFacility(id: string): Promise<void>;

  upsertDepartment(input: AdminUpsertDepartmentInput): Promise<unknown>;
  deleteDepartment(id: string): Promise<void>;

  upsertMembership(input: AdminUpsertMembershipInput): Promise<unknown>;
  deleteMembership(id: string): Promise<void>;
}
