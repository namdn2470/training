export type IdpStatus = "ACTIVE" | "INACTIVE";
export type IdpItemRefKind = "COURSE" | "CERTIFICATE" | "REFERENCE";
export type IdpAssignmentStatus =
  "PENDING_APPROVAL" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE" | "CANCELLED" | "REJECTED";
export type IdpItemStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE";

export interface IdpTemplateRecord {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  specialty: string | null;
  position: string | null;
  description: string | null;
  status: IdpStatus;
  created_at: string;
  updated_at: string;
}

export interface IdpTemplateItemRecord {
  id: string;
  template_id: string;
  ref_kind: IdpItemRefKind;
  ref_id: string | null;
  ref_label: string;
  required: boolean;
  due_months: number;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface IdpAssignmentRecord {
  id: string;
  tenant_id: string;
  user_id: string;
  template_id: string;
  start_date: string;
  due_date: string | null;
  status: IdpAssignmentStatus;
  notes: string | null;
  progress_pct: number;
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface IdpAssignmentItemRecord {
  id: string;
  assignment_id: string;
  template_item_id: string;
  status: IdpItemStatus;
  due_date: string | null;
  completed_at: string | null;
  source_enrollment_id: string | null;
  source_certificate_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpsertIdpTemplateInput {
  id?: string;
  tenant_id: string;
  code: string;
  name: string;
  specialty?: string | null;
  position?: string | null;
  description?: string | null;
  status?: IdpStatus;
}

export interface UpsertIdpTemplateItemInput {
  id?: string;
  template_id: string;
  ref_kind: IdpItemRefKind;
  ref_id?: string | null;
  ref_label: string;
  required?: boolean;
  due_months?: number;
  order_index?: number;
}

export interface AssignIdpInput {
  tenant_id: string;
  user_id: string;
  template_id: string;
  start_date?: string;
  due_date?: string | null;
  notes?: string | null;
}

export interface IdpAssignmentWithTemplate extends IdpAssignmentRecord {
  template?: IdpTemplateRecord;
}

export interface IdpDepartmentReportRow {
  department_id: string | null;
  department_code: string | null;
  department_name: string;
  facility_id: string | null;
  facility_name: string | null;
  total_assignments: number;
  completed: number;
  in_progress: number;
  pending_approval: number;
  overdue: number;
  cancelled_or_rejected: number;
  avg_progress_pct: number;
  compliance_pct: number;
}

export interface IdpSpecialtyReportRow {
  specialty: string;
  total_assignments: number;
  completed: number;
  in_progress: number;
  pending_approval: number;
  overdue: number;
  cancelled_or_rejected: number;
  avg_progress_pct: number;
  compliance_pct: number;
}

export interface IdpRepository {
  listTemplates(tenantId: string): Promise<IdpTemplateRecord[]>;
  upsertTemplate(input: UpsertIdpTemplateInput): Promise<IdpTemplateRecord | null>;
  deleteTemplate(id: string): Promise<void>;

  listTemplateItems(templateId: string): Promise<IdpTemplateItemRecord[]>;
  upsertTemplateItem(input: UpsertIdpTemplateItemInput): Promise<IdpTemplateItemRecord | null>;
  deleteTemplateItem(id: string): Promise<void>;

  listAssignmentsForTenant(tenantId: string): Promise<IdpAssignmentWithTemplate[]>;
  listAssignmentsForUser(userId: string): Promise<IdpAssignmentWithTemplate[]>;
  listAssignmentItems(assignmentId: string): Promise<IdpAssignmentItemRecord[]>;

  createAssignment(input: AssignIdpInput): Promise<IdpAssignmentRecord | null>;
  approveAssignment(id: string, approverId: string): Promise<void>;
  rejectAssignment(id: string, approverId: string, reason: string): Promise<void>;
  updateItemStatus(id: string, status: IdpItemStatus): Promise<void>;
  cancelAssignment(id: string): Promise<void>;

  reportByDepartment(tenantId: string): Promise<IdpDepartmentReportRow[]>;
  reportBySpecialty(tenantId: string): Promise<IdpSpecialtyReportRow[]>;
}
