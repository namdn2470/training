/**
 * Repository contract for the "Training class" bounded context: training_classes,
 * training_lecturers, training_class_lecturers, training_sessions. These 4 tables
 * share tenant-scoped RLS and are edited together on the class management screens.
 * Aggregation (session counts, attendance %) is caller-side; the repo only exposes
 * plain CRUD + relational reads.
 */

export type ClassStatus =
  | "DRAFT"
  | "OPEN"
  | "CLOSED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";
export type ClassMode = "IN_PERSON" | "ONLINE" | "HYBRID";
export type PersonStatus = "ACTIVE" | "INACTIVE";
export type ClassLecturerRole = "LEAD" | "ASSISTANT" | "GUEST";
export type SessionStatus = "DRAFT" | "SCHEDULED" | "COMPLETED" | "CANCELLED";

export interface TrainingCourseRecord {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  description: string | null;
  status: ClassStatus;
  start_date: string | null;
  end_date: string | null;
  note: string | null;
}

export interface TrainingCourseInsertInput {
  code: string;
  name: string;
  description?: string | null;
  status?: ClassStatus;
  start_date?: string | null;
  end_date?: string | null;
  note?: string | null;
}
export type TrainingCourseUpdateInput = Partial<TrainingCourseInsertInput>;

export interface TrainingClassRecord {
  id: string;
  tenant_id: string;
  course_id: string | null;
  code: string;
  name: string;
  description: string | null;
  mode: ClassMode;
  status: ClassStatus;
  total_hours: number;
  total_sessions: number;
  quota: number;
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  facility_id: string | null;
  /** Tier-1 class configuration (see docs: two-tier training configuration). */
  specialty_code: string | null;
  min_quota: number;
  schedule_note: string | null;
  registration_deadline: string | null;
  required_documents: string[];
  tuition_fee: number;
  public_registration: boolean;
  lead_lecturer_id: string | null;
  contract_template_id: string | null;
  certificate_template_id: string | null;
}

export interface TrainingLecturerRecord {
  id: string;
  tenant_id: string;
  code: string;
  full_name: string;
  title: string | null;
  specialty: string | null;
  email: string | null;
  phone: string | null;
  status: PersonStatus;
  facility_id: string | null;
}

export interface ClassLecturerAssignmentRecord {
  id: string;
  class_id: string;
  lecturer_id: string;
  role: ClassLecturerRole;
  lecturer: {
    code: string;
    full_name: string;
    title: string | null;
    specialty: string | null;
  };
}

export interface TrainingSessionRecord {
  id: string;
  tenant_id: string;
  class_id: string;
  lecturer_id: string | null;
  facility_id: string | null;
  session_no: number;
  title: string;
  location: string | null;
  start_at: string;
  end_at: string;
  status: SessionStatus;
  notes: string | null;
  class: { code: string; name: string } | null;
  lecturer: { code: string; full_name: string } | null;
  facility: { name: string } | null;
}

export interface TrainingClassInsertInput {
  course_id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  mode?: ClassMode;
  status?: ClassStatus;
  total_hours?: number;
  total_sessions?: number;
  quota?: number;
  start_date?: string | null;
  end_date?: string | null;
  location?: string | null;
  specialty_code?: string | null;
  min_quota?: number;
  schedule_note?: string | null;
  registration_deadline?: string | null;
  required_documents?: string[];
  tuition_fee?: number;
  public_registration?: boolean;
  lead_lecturer_id?: string | null;
  contract_template_id?: string | null;
  certificate_template_id?: string | null;
}
export type TrainingClassUpdateInput = Partial<TrainingClassInsertInput>;

export interface TrainingLecturerInsertInput {
  code: string;
  full_name: string;
  title?: string | null;
  specialty?: string | null;
  email?: string | null;
  phone?: string | null;
  status?: PersonStatus;
}
export type TrainingLecturerUpdateInput = Partial<TrainingLecturerInsertInput>;

export interface ClassLecturerAssignInput {
  classId: string;
  lecturerId: string;
  role: ClassLecturerRole;
}

export interface TrainingSessionUpsertInput {
  id?: string;
  class_id: string;
  lecturer_id: string | null;
  facility_id: string | null;
  session_no: number;
  title: string;
  location: string | null;
  start_at: string;
  end_at: string;
  status: SessionStatus;
  notes: string | null;
}

export interface TrainingClassRepository {
  // Courses
  listCourses(tenantId: string): Promise<readonly TrainingCourseRecord[]>;
  insertCourse(tenantId: string, input: TrainingCourseInsertInput): Promise<void>;
  updateCourse(id: string, patch: TrainingCourseUpdateInput): Promise<void>;
  deleteCourse(id: string): Promise<void>;

  // Classes
  listClasses(tenantId: string): Promise<readonly TrainingClassRecord[]>;
  getClassById(id: string): Promise<TrainingClassRecord | null>;
  insertClass(tenantId: string, input: TrainingClassInsertInput): Promise<void>;
  updateClass(id: string, patch: TrainingClassUpdateInput): Promise<void>;
  deleteClass(id: string): Promise<void>;

  // Lecturers
  listLecturers(tenantId: string): Promise<readonly TrainingLecturerRecord[]>;
  getLecturerById(id: string): Promise<TrainingLecturerRecord | null>;
  insertLecturer(tenantId: string, input: TrainingLecturerInsertInput): Promise<void>;
  updateLecturer(id: string, patch: TrainingLecturerUpdateInput): Promise<void>;
  deleteLecturer(id: string): Promise<void>;

  // Class-lecturer assignments
  listClassLecturers(
    tenantId: string,
    classId: string,
  ): Promise<readonly ClassLecturerAssignmentRecord[]>;
  listLecturerAssignments(
    tenantId: string,
    lecturerId: string,
  ): Promise<
    readonly {
      id: string;
      role: ClassLecturerRole;
      class: Pick<
        TrainingClassRecord,
        "id" | "code" | "name" | "status" | "start_date" | "end_date" | "total_hours"
      >;
    }[]
  >;
  listLecturerTeachingHours(tenantId: string): Promise<
    readonly {
      lecturer_id: string;
      total_hours: number;
      completed_hours: number;
      class_count: number;
    }[]
  >;
  assignLecturer(tenantId: string, input: ClassLecturerAssignInput): Promise<void>;
  updateClassLecturerRole(id: string, role: ClassLecturerRole): Promise<void>;
  unassignLecturer(id: string): Promise<void>;

  // Sessions
  listSessions(tenantId: string, classId: string | null): Promise<readonly TrainingSessionRecord[]>;
  getSessionById(id: string): Promise<TrainingSessionRecord | null>;
  upsertSession(tenantId: string, input: TrainingSessionUpsertInput): Promise<void>;
  deleteSession(id: string): Promise<void>;
}
