/** Snake-case row shapes for BE-1.1 organization tables. Kept adapter-local. */
export interface TenantRow {
  id: string;
  code: string;
  name: string;
  short_name: string | null;
  status: string;
  default_locale: string;
  timezone: string;
  created_at: string;
  updated_at: string;
  row_version: number;
}

export interface FacilityRow {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  short_name: string | null;
  facility_type: string;
  status: string;
  province_code: string | null;
  timezone: string;
  created_at: string;
  updated_at: string;
  row_version: number;
}

export interface DepartmentRow {
  id: string;
  tenant_id: string;
  facility_id: string;
  parent_department_id: string | null;
  code: string;
  name: string;
  short_name: string | null;
  department_type: string;
  status: string;
  path: string;
  depth: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
  row_version: number;
}

export interface OrganizationMembershipRow {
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
  created_at: string;
  updated_at: string;
  row_version: number;
}
