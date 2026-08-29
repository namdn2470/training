/**
 * Repository contract for the Training student bounded context:
 * training_students + training_enrollments. Class aggregate updates remain in
 * TrainingClassRepository; results/attendance/certificates are handled by later
 * sub-domains.
 */

export type PersonStatus = "ACTIVE" | "INACTIVE";
export type EnrollmentStatus = "ENROLLED" | "WITHDRAWN" | "COMPLETED" | "FAILED";

export interface TrainingStudentRecord {
  id: string;
  tenant_id: string;
  code: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  citizen_id: string | null;
  job_title: string | null;
  status: PersonStatus;
  facility_id: string | null;
}

export interface ClassEnrollmentRecord {
  id: string;
  tenant_id: string;
  class_id: string;
  student_id: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  withdrew_at: string | null;
  note: string | null;
  student: {
    code: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    job_title: string | null;
  };
}

export interface TrainingStudentInsertInput {
  code: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  citizen_id?: string | null;
  job_title?: string | null;
  status?: PersonStatus;
}

export type TrainingStudentUpdateInput = Partial<TrainingStudentInsertInput>;

export interface EnrollStudentInput {
  classId: string;
  studentId: string;
  note?: string | null;
}

export interface EnrollmentStatusUpdateInput {
  status: EnrollmentStatus;
  note?: string | null;
  withdrewAt: string | null;
}

export type StudentLearningStats = {
  student_id: string;
  total_sessions: number;
  total_hours: number;
  completed_sessions: number;
  completed_hours: number;
  class_count: number;
  completed_class_count: number;
};

export interface TrainingStudentRepository {
  // Students
  listStudents(tenantId: string): Promise<readonly TrainingStudentRecord[]>;
  getStudentById(id: string): Promise<TrainingStudentRecord | null>;
  insertStudent(tenantId: string, input: TrainingStudentInsertInput): Promise<void>;
  updateStudent(id: string, patch: TrainingStudentUpdateInput): Promise<void>;
  deleteStudent(id: string): Promise<void>;

  // Enrollments
  listEnrollments(tenantId: string, classId: string): Promise<readonly ClassEnrollmentRecord[]>;
  getEnrollmentById(id: string): Promise<ClassEnrollmentRecord | null>;
  enrollStudent(tenantId: string, input: EnrollStudentInput): Promise<void>;
  enrollStudentsBulk(
    tenantId: string,
    classId: string,
    studentIds: readonly string[],
  ): Promise<void>;
  updateEnrollmentStatus(id: string, input: EnrollmentStatusUpdateInput): Promise<void>;
  deleteEnrollment(id: string): Promise<void>;

  // Aggregates
  listStudentLearningStats(tenantId: string): Promise<readonly StudentLearningStats[]>;
}
