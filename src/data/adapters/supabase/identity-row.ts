/** Snake-case row shapes for BE-1.2 identity/RBAC tables. Adapter-local. */

export interface UserProfileRow {
  id: string;
  auth_user_id: string;
  employee_code: string | null;
  display_name: string;
  full_name: string | null;
  email_normalized: string | null;
  phone: string | null;
  job_title: string | null;
  professional_title: string | null;
  default_locale: string;
  timezone: string;
  status: string;
  created_at: string;
  updated_at: string;
  row_version: number;
}

export interface RoleRow {
  id: string;
  tenant_id: string | null;
  code: string;
  name: string;
  description: string | null;
  role_type: string;
  scope_type: string;
  is_system: boolean;
  status: string;
  created_at: string;
  updated_at: string;
  row_version: number;
}

export interface PermissionRow {
  id: string;
  code: string;
  module: string;
  resource: string;
  action: string;
  description: string | null;
  risk_level: string;
  is_system: boolean;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface RoleAssignmentRow {
  id: string;
  tenant_id: string | null;
  user_id: string;
  role_id: string;
  facility_id: string | null;
  department_id: string | null;
  scope_type: string;
  status: string;
  valid_from: string | null;
  valid_to: string | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
  row_version: number;
}
