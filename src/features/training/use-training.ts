import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { getRepositories } from "@/data/repository-provider";
import type {
  TrainingClassUpdateInput,
  TrainingLecturerUpdateInput,
} from "@/data/contracts/training-class-repository";
import type { TrainingStudentUpdateInput } from "@/data/contracts/training-student-repository";
import {
  normalizeResultGrade,
  type ResultGrade,
} from "@/data/contracts/training-result-repository";
import { normalizeClassOrCourseCode } from "./code-formatter";

export type ClassStatus =
  | "DRAFT"
  | "OPEN"
  | "CLOSED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";
export type ClassMode = "IN_PERSON" | "ONLINE" | "HYBRID";
export type PersonStatus = "ACTIVE" | "INACTIVE";

export type TrainingCourse = {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  description: string | null;
  status: ClassStatus;
  start_date: string | null;
  end_date: string | null;
  note: string | null;
};

export type TrainingClass = {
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
};

export type TrainingStudent = {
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
};

export type TrainingLecturer = {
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
};

export type ClassLecturerRole = "LEAD" | "ASSISTANT" | "GUEST";
export type ClassLecturerAssignment = {
  id: string;
  class_id: string;
  lecturer_id: string;
  role: ClassLecturerRole;
  lecturer: { code: string; full_name: string; title: string | null; specialty: string | null };
};

export type EnrollmentStatus = "ENROLLED" | "WITHDRAWN" | "COMPLETED" | "FAILED";
export type ClassEnrollment = {
  id: string;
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
};

function toClassUpdate(values: Partial<TrainingClass>): TrainingClassUpdateInput {
  const patch: TrainingClassUpdateInput = {};
  if (values.course_id !== undefined) patch.course_id = values.course_id || null;
  if (values.code !== undefined) patch.code = values.code;
  if (values.name !== undefined) patch.name = values.name;
  if (values.description !== undefined) patch.description = values.description || null;
  if (values.mode !== undefined) patch.mode = values.mode;
  if (values.status !== undefined) patch.status = values.status;
  if (values.total_hours !== undefined) patch.total_hours = Number(values.total_hours ?? 0);
  if (values.total_sessions !== undefined) patch.total_sessions = Number(values.total_sessions ?? 0);
  if (values.quota !== undefined) patch.quota = Number(values.quota ?? 0);
  if (values.start_date !== undefined) patch.start_date = values.start_date || null;
  if (values.end_date !== undefined) patch.end_date = values.end_date || null;
  if (values.location !== undefined) patch.location = values.location || null;
  if (values.specialty_code !== undefined) patch.specialty_code = values.specialty_code || null;
  if (values.min_quota !== undefined) patch.min_quota = Number(values.min_quota ?? 0);
  if (values.schedule_note !== undefined) patch.schedule_note = values.schedule_note || null;
  if (values.registration_deadline !== undefined)
    patch.registration_deadline = values.registration_deadline || null;
  if (values.required_documents !== undefined)
    patch.required_documents = values.required_documents ?? [];
  if (values.tuition_fee !== undefined) patch.tuition_fee = Number(values.tuition_fee ?? 0);
  if (values.public_registration !== undefined)
    patch.public_registration = Boolean(values.public_registration);
  if (values.lead_lecturer_id !== undefined)
    patch.lead_lecturer_id = values.lead_lecturer_id || null;
  if (values.contract_template_id !== undefined)
    patch.contract_template_id = values.contract_template_id || null;
  if (values.certificate_template_id !== undefined)
    patch.certificate_template_id = values.certificate_template_id || null;
  return patch;
}

function toStudentUpdate(values: Partial<TrainingStudent>): TrainingStudentUpdateInput {
  const patch: TrainingStudentUpdateInput = {};
  if (values.code !== undefined) patch.code = values.code;
  if (values.full_name !== undefined) patch.full_name = values.full_name;
  if (values.email !== undefined) patch.email = values.email || null;
  if (values.phone !== undefined) patch.phone = values.phone || null;
  if (values.citizen_id !== undefined) patch.citizen_id = values.citizen_id || null;
  if (values.job_title !== undefined) patch.job_title = values.job_title || null;
  if (values.status !== undefined) patch.status = values.status;
  return patch;
}

function toLecturerUpdate(values: Partial<TrainingLecturer>): TrainingLecturerUpdateInput {
  const patch: TrainingLecturerUpdateInput = {};
  if (values.code !== undefined) patch.code = values.code;
  if (values.full_name !== undefined) patch.full_name = values.full_name;
  if (values.title !== undefined) patch.title = values.title || null;
  if (values.specialty !== undefined) patch.specialty = values.specialty || null;
  if (values.email !== undefined) patch.email = values.email || null;
  if (values.phone !== undefined) patch.phone = values.phone || null;
  if (values.status !== undefined) patch.status = values.status;
  return patch;
}

const qk = {
  classes: (t: string | null) => ["training", "classes", t] as const,
  class: (t: string | null, id: string | null) => ["training", "class", t, id] as const,
  students: (t: string | null) => ["training", "students", t] as const,
  student: (t: string | null, id: string | null) => ["training", "student", t, id] as const,
  lecturers: (t: string | null) => ["training", "lecturers", t] as const,
  lecturer: (t: string | null, id: string | null) => ["training", "lecturer", t, id] as const,
  results: (t: string | null) => ["training", "results", t] as const,
  certs: (t: string | null) => ["training", "certificates", t] as const,
  classLecturers: (t: string | null, c: string | null) =>
    ["training", "class-lecturers", t, c] as const,
  enrollments: (t: string | null, c: string | null) => ["training", "enrollments", t, c] as const,
};

// ============ CLASSES ============
export function useClasses(tenantId: string | null) {
  return useQuery({
    queryKey: qk.classes(tenantId),
    enabled: !!tenantId,
    queryFn: async () =>
      (await getRepositories().trainingClass.listClasses(tenantId!)) as TrainingClass[],
  });
}

export function useClass(tenantId: string | null, classId: string | null) {
  return useQuery({
    queryKey: qk.class(tenantId, classId),
    enabled: !!tenantId && !!classId,
    queryFn: async () =>
      (await getRepositories().trainingClass.getClassById(classId!)) as TrainingClass | null,
  });
}

export function useCourses(tenantId: string | null) {
  return useQuery({
    queryKey: [...qk.classes(tenantId), "courses"],
    enabled: !!tenantId,
    queryFn: async () =>
      (await getRepositories().trainingClass.listCourses(tenantId!)) as TrainingCourse[],
  });
}

export function useCreateCourse(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Partial<TrainingCourse>) => {
      if (!tenantId) throw new Error("Chưa có tenant");
      const cleanCode = normalizeClassOrCourseCode(v.code!, "K");
      await getRepositories().trainingClass.insertCourse(tenantId, {
        code: cleanCode,
        name: v.name!.trim(),
        description: v.description || null,
        status: (v.status ?? "DRAFT") as ClassStatus,
        start_date: v.start_date || null,
        end_date: v.end_date || null,
        note: v.note || null,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classes(tenantId) }),
  });
}

export function useUpdateCourse(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<TrainingCourse> }) => {
      await getRepositories().trainingClass.updateCourse(id, {
        ...(values.code !== undefined ? { code: normalizeClassOrCourseCode(values.code, "K") } : {}),
        ...(values.name !== undefined ? { name: values.name.trim() } : {}),
        ...(values.description !== undefined ? { description: values.description || null } : {}),
        ...(values.status !== undefined ? { status: values.status } : {}),
        ...(values.start_date !== undefined ? { start_date: values.start_date || null } : {}),
        ...(values.end_date !== undefined ? { end_date: values.end_date || null } : {}),
        ...(values.note !== undefined ? { note: values.note || null } : {}),
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classes(tenantId) }),
  });
}

export function useDeleteCourse(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingClass.deleteCourse(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classes(tenantId) }),
  });
}

export function useCreateClass(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Partial<TrainingClass>) => {
      if (!tenantId) throw new Error("Chưa có tenant");
      const cleanCode = normalizeClassOrCourseCode(v.code!, "LOP");
      await getRepositories().trainingClass.insertClass(tenantId, {
        course_id: v.course_id || null,
        code: cleanCode,
        name: v.name!.trim(),
        description: v.description || null,
        mode: (v.mode ?? "IN_PERSON") as ClassMode,
        status: (v.status ?? "DRAFT") as ClassStatus,
        total_hours: Number(v.total_hours ?? 0),
        total_sessions: Number(v.total_sessions ?? 0),
        quota: Number(v.quota ?? 0),
        start_date: v.start_date || null,
        end_date: v.end_date || null,
        location: v.location || null,
        specialty_code: v.specialty_code || null,
        min_quota: Number(v.min_quota ?? 0),
        schedule_note: v.schedule_note || null,
        registration_deadline: v.registration_deadline || null,
        required_documents: v.required_documents ?? [],
        tuition_fee: Number(v.tuition_fee ?? 0),
        public_registration: Boolean(v.public_registration),
        lead_lecturer_id: v.lead_lecturer_id || null,
        contract_template_id: v.contract_template_id || null,
        certificate_template_id: v.certificate_template_id || null,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classes(tenantId) }),
  });
}

export function useUpdateClass(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<TrainingClass> }) => {
      await getRepositories().trainingClass.updateClass(id, toClassUpdate(values));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classes(tenantId) }),
  });
}

export function useDeleteClass(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingClass.deleteClass(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classes(tenantId) }),
  });
}

// ============ STUDENTS ============
export function useStudents(tenantId: string | null) {
  return useQuery({
    queryKey: qk.students(tenantId),
    enabled: !!tenantId,
    queryFn: async () =>
      (await getRepositories().trainingStudent.listStudents(tenantId!)) as TrainingStudent[],
  });
}

export function useStudent(tenantId: string | null, studentId: string | null) {
  return useQuery({
    queryKey: qk.student(tenantId, studentId),
    enabled: !!tenantId && !!studentId,
    queryFn: async () =>
      (await getRepositories().trainingStudent.getStudentById(studentId!)) as TrainingStudent | null,
  });
}

export function useCreateStudent(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Partial<TrainingStudent>) => {
      if (!tenantId) throw new Error("Chưa có tenant");
      await getRepositories().trainingStudent.insertStudent(tenantId, {
        code: v.code!,
        full_name: v.full_name!,
        email: v.email || null,
        phone: v.phone || null,
        job_title: v.job_title || null,
        status: (v.status ?? "ACTIVE") as PersonStatus,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.students(tenantId) }),
  });
}

export function useUpdateStudent(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<TrainingStudent> }) => {
      await getRepositories().trainingStudent.updateStudent(id, toStudentUpdate(values));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.students(tenantId) }),
  });
}

export function useDeleteStudent(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingStudent.deleteStudent(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.students(tenantId) }),
  });
}

// ============ LECTURERS ============
export function useLecturers(tenantId: string | null) {
  return useQuery({
    queryKey: qk.lecturers(tenantId),
    enabled: !!tenantId,
    queryFn: async () =>
      (await getRepositories().trainingClass.listLecturers(tenantId!)) as TrainingLecturer[],
  });
}

export function useLecturer(tenantId: string | null, lecturerId: string | null) {
  return useQuery({
    queryKey: qk.lecturer(tenantId, lecturerId),
    enabled: !!tenantId && !!lecturerId,
    queryFn: async () =>
      (await getRepositories().trainingClass.getLecturerById(
        lecturerId!,
      )) as TrainingLecturer | null,
  });
}

export function useCreateLecturer(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: Partial<TrainingLecturer>) => {
      if (!tenantId) throw new Error("Chưa có tenant");
      await getRepositories().trainingClass.insertLecturer(tenantId, {
        code: v.code!,
        full_name: v.full_name!,
        title: v.title || null,
        specialty: v.specialty || null,
        email: v.email || null,
        phone: v.phone || null,
        status: (v.status ?? "ACTIVE") as PersonStatus,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.lecturers(tenantId) }),
  });
}

export function useUpdateLecturer(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Partial<TrainingLecturer> }) => {
      await getRepositories().trainingClass.updateLecturer(id, toLecturerUpdate(values));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.lecturers(tenantId) }),
  });
}

export function useDeleteLecturer(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingClass.deleteLecturer(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.lecturers(tenantId) }),
  });
}

// ============ RESULTS ============
export type ResultRow = {
  id: string;
  enrollment_id: string;
  score: number | null;
  grade: string | null;
  passed: boolean;
  attendance_rate: number | null;
  finalized_at: string | null;
  student_name: string;
  student_code: string;
  class_code: string;
  class_name: string;
};

export function useResults(tenantId: string | null) {
  return useQuery({
    queryKey: qk.results(tenantId),
    enabled: !!tenantId,
    queryFn: async (): Promise<ResultRow[]> => {
      const rows = await getRepositories().trainingResult.listByTenant(tenantId!);
      return rows.map((r) => ({
        id: r.id,
        enrollment_id: r.enrollment_id,
        score: r.score,
        grade: r.grade,
        passed: r.passed,
        attendance_rate: r.attendance_rate,
        finalized_at: r.finalized_at,
        student_code: r.student_code,
        student_name: r.student_name,
        class_code: r.class_code,
        class_name: r.class_name,
      }));
    },
  });
}

// ============ CERTIFICATES ============
export type CertRow = {
  id: string;
  code: string;
  status: string;
  issued_at: string;
  expire_at: string | null;
  verification_hash: string;
  student_name: string;
  student_code: string;
  class_code: string;
  class_name: string;
};

export function useCertificates(tenantId: string | null) {
  return useQuery({
    queryKey: qk.certs(tenantId),
    enabled: !!tenantId,
    queryFn: async (): Promise<CertRow[]> => {
      const rows = await getRepositories().trainingCertificate.listByTenant(tenantId!);
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        status: r.status,
        issued_at: r.issued_at,
        expire_at: r.expire_at,
        verification_hash: r.verification_hash,
        student_code: r.student_code,
        student_name: r.student_name,
        class_code: r.class_code,
        class_name: r.class_name,
      }));
    },
  });
}

// ============ CLASS LECTURER ASSIGNMENTS ============
export function useClassLecturers(tenantId: string | null, classId: string | null) {
  return useQuery({
    queryKey: qk.classLecturers(tenantId, classId),
    enabled: !!tenantId && !!classId,
    queryFn: async () =>
      (await getRepositories().trainingClass.listClassLecturers(
        tenantId!,
        classId!,
      )) as ClassLecturerAssignment[],
  });
}

export function useAssignLecturer(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ lecturer_id, role }: { lecturer_id: string; role: ClassLecturerRole }) => {
      if (!tenantId || !classId) throw new Error("Thiếu tenant/lớp");
      await getRepositories().trainingClass.assignLecturer(tenantId, {
        classId,
        lecturerId: lecturer_id,
        role,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classLecturers(tenantId, classId) }),
  });
}

export function useUpdateClassLecturerRole(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: ClassLecturerRole }) => {
      await getRepositories().trainingClass.updateClassLecturerRole(id, role);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classLecturers(tenantId, classId) }),
  });
}

export function useUnassignLecturer(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingClass.unassignLecturer(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.classLecturers(tenantId, classId) }),
  });
}

export type LecturerAssignmentRow = {
  id: string;
  role: ClassLecturerRole;
  class: {
    id: string;
    code: string;
    name: string;
    status: ClassStatus;
    start_date: string | null;
    end_date: string | null;
    total_hours: number;
  };
};

export function useLecturerHistory(tenantId: string | null, lecturerId: string | null) {
  return useQuery({
    queryKey: ["training", "lecturer-history", tenantId, lecturerId] as const,
    enabled: !!tenantId && !!lecturerId,
    queryFn: async (): Promise<LecturerAssignmentRow[]> => {
      const rows = await getRepositories().trainingClass.listLecturerAssignments(
        tenantId!,
        lecturerId!,
      );
      return rows.map((r) => ({ id: r.id, role: r.role, class: { ...r.class } }));
    },
  });
}

export type LecturerTeachingHours = {
  lecturer_id: string;
  total_hours: number;
  completed_hours: number;
  class_count: number;
};

export function useLecturerTeachingHours(tenantId: string | null) {
  return useQuery({
    queryKey: ["training", "lecturer-teaching-hours", tenantId] as const,
    enabled: !!tenantId,
    queryFn: async (): Promise<LecturerTeachingHours[]> => {
      const rows = await getRepositories().trainingClass.listLecturerTeachingHours(tenantId!);
      return rows.map((r) => ({ ...r }));
    },
  });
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

export function useStudentLearningStats(tenantId: string | null) {
  return useQuery({
    queryKey: ["training", "student-learning-stats", tenantId] as const,
    enabled: !!tenantId,
    queryFn: async (): Promise<StudentLearningStats[]> => {
      const rows = await getRepositories().trainingStudent.listStudentLearningStats(tenantId!);
      return rows.map((r) => ({ ...r }));
    },
  });
}

export function useStudentHistory(tenantId: string | null, studentCode: string | null) {
  return useQuery({
    queryKey: ["training", "student-history", tenantId, studentCode] as const,
    enabled: !!tenantId && !!studentCode,
    queryFn: async () => {
      const [results, certs] = await Promise.all([
        getRepositories().trainingResult.listByTenant(tenantId!),
        getRepositories().trainingCertificate.listByTenant(tenantId!),
      ]);
      return {
        results: results.filter((r) => r.student_code === studentCode),
        certificates: certs.filter((c) => c.student_code === studentCode),
      };
    },
  });
}

// ============ ENROLLMENTS ============
export function useEnrollments(tenantId: string | null, classId: string | null) {
  return useQuery({
    queryKey: qk.enrollments(tenantId, classId),
    enabled: !!tenantId && !!classId,
    queryFn: async () =>
      [
        ...(await getRepositories().trainingStudent.listEnrollments(tenantId!, classId!)),
      ] as ClassEnrollment[],
  });
}

export function useEnrollStudent(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ student_id, note }: { student_id: string; note?: string | null }) => {
      if (!tenantId || !classId) throw new Error("Thiếu tenant/lớp");
      await getRepositories().trainingStudent.enrollStudent(tenantId, {
        classId,
        studentId: student_id,
        note,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.enrollments(tenantId, classId) }),
  });
}

export function useEnrollStudentsBulk(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (student_ids: string[]) => {
      if (!tenantId || !classId) throw new Error("Thiếu tenant/lớp");
      if (student_ids.length === 0) return;
      await getRepositories().trainingStudent.enrollStudentsBulk(tenantId, classId, student_ids);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.enrollments(tenantId, classId) }),
  });
}

export function useUpdateEnrollmentStatus(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      status,
      note,
    }: {
      id: string;
      status: EnrollmentStatus;
      note?: string | null;
    }) => {
      await getRepositories().trainingStudent.updateEnrollmentStatus(id, {
        status,
        note,
        withdrewAt: status === "WITHDRAWN" ? new Date().toISOString() : null,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.enrollments(tenantId, classId) }),
  });
}

export function useDeleteEnrollment(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await getRepositories().trainingStudent.deleteEnrollment(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.enrollments(tenantId, classId) }),
  });
}

// ============ RESULTS CRUD ============
export type { ResultGrade, ResultHistoryAction } from "@/data/contracts/training-result-repository";
export type ClassResultRow = {
  enrollment_id: string;
  student_id: string;
  student_code: string;
  student_name: string;
  enrollment_status: EnrollmentStatus;
  result_id: string | null;
  score: number | null;
  grade: ResultGrade | null;
  passed: boolean;
  attendance_rate: number | null;
  note: string | null;
  finalized_at: string | null;
  attendance_computed: number | null;
  certificate_id: string | null;
  certificate_code: string | null;
  certificate_status: string | null;
};

export function useClassResults(tenantId: string | null, classId: string | null) {
  return useQuery({
    queryKey: ["training", "class-results", tenantId, classId],
    enabled: !!tenantId && !!classId,
    queryFn: async (): Promise<ClassResultRow[]> => {
      const repos = getRepositories();
      const enrolls = await repos.trainingStudent.listEnrollments(tenantId!, classId!);

      const enrollIds = enrolls.map((r) => r.id);
      if (enrollIds.length === 0) return [];

      const [resultRows, certRows, attRows, classes] = await Promise.all([
        repos.trainingResult.listByEnrollments(enrollIds),
        repos.trainingCertificate.listByEnrollments(enrollIds),
        repos.trainingAttendance.listByClass(tenantId!, classId!),
        repos.trainingClass.listClasses(tenantId!),
      ]);

      const classRow = classes.find((c) => c.id === classId);
      const totalSessions = Math.max(1, classRow?.total_sessions ?? 1);
      const attMap = new Map<string, { present: number; total: number }>();
      for (const a of attRows) {
        const cur = attMap.get(a.enrollment_id) ?? { present: 0, total: 0 };
        cur.total += 1;
        if (a.status === "PRESENT" || a.status === "LATE") cur.present += 1;
        attMap.set(a.enrollment_id, cur);
      }
      const resMap = new Map(resultRows.map((r) => [r.enrollment_id, r]));
      const certMap = new Map(certRows.map((c) => [c.enrollment_id, c]));

      return enrolls.map((en) => {
        const eid = en.id;
        const stu = en.student;
        const res = resMap.get(eid);
        const cert = certMap.get(eid);
        const att = attMap.get(eid);
        const computed = att ? Math.round((att.present / totalSessions) * 100 * 100) / 100 : null;
        return {
          enrollment_id: eid,
          student_id: en.student_id,
          student_code: stu.code,
          student_name: stu.full_name,
          enrollment_status: en.status,
          result_id: res?.id ?? null,
          score: res?.score ?? null,
          grade: normalizeResultGrade(res?.grade) ?? null,
          passed: res?.passed ?? false,
          attendance_rate: res?.attendance_rate ?? null,
          note: res?.note ?? null,
          finalized_at: res?.finalized_at ?? null,
          attendance_computed: computed,
          certificate_id: (cert?.id as string) ?? null,
          certificate_code: (cert?.code as string) ?? null,
          certificate_status: (cert?.status as string) ?? null,
        };
      });
    },
  });
}

export type ResultsHistoryRow = {
  id: string;
  result_id: string | null;
  enrollment_id: string;
  class_id: string;
  student_id: string;
  action: "created" | "updated" | "deleted" | "finalized" | "unfinalized";
  previous_score: number | null;
  new_score: number | null;
  previous_grade: ResultGrade | null;
  new_grade: ResultGrade | null;
  previous_attendance_rate: number | null;
  new_attendance_rate: number | null;
  previous_passed: boolean | null;
  new_passed: boolean | null;
  previous_finalized_at: string | null;
  new_finalized_at: string | null;
  previous_note: string | null;
  new_note: string | null;
  actor_email: string | null;
  created_at: string;
};

export function useSaveResult(
  tenantId: string | null,
  classId: string | null,
  actor?: { id: string | null; email: string },
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: {
      enrollment_id: string;
      student_id: string;
      result_id: string | null;
      score: number | null;
      grade: ResultGrade | null;
      attendance_rate: number | null;
      passed: boolean;
      note: string | null;
      finalize: boolean;
      previous?: {
        score: number | null;
        grade: ResultGrade | null;
        attendance_rate: number | null;
        passed: boolean;
        note: string | null;
        finalized_at: string | null;
      };
    }) => {
      if (!tenantId || !classId) throw new Error("Thiếu tenant/lớp");
      const newFinalizedAt = v.finalize
        ? (v.previous?.finalized_at ?? new Date().toISOString())
        : null;
      const payload = {
        tenant_id: tenantId,
        enrollment_id: v.enrollment_id,
        score: v.score,
        grade: normalizeResultGrade(v.grade),
        attendance_rate: v.attendance_rate,
        passed: v.passed,
        note: v.note,
        finalized_at: newFinalizedAt,
      };
      const repo = getRepositories().trainingResult;
      const existing =
        (await repo.listByEnrollments([v.enrollment_id]))[0] ??
        (v.result_id ? { id: v.result_id } : null);
      let resultId = existing?.id ?? null;
      let action: ResultsHistoryRow["action"] = existing ? "updated" : "created";
      if (existing) {
        await repo.updateResult(existing.id, payload);
        const prevFinal = v.previous?.finalized_at ?? null;
        if (!prevFinal && newFinalizedAt) action = "finalized";
        else if (prevFinal && !newFinalizedAt) action = "unfinalized";
      } else {
        const ins = await repo.insertResult(payload);
        resultId = ins.id;
      }

      try {
        await repo.insertHistory({
          tenant_id: tenantId,
          result_id: resultId,
          enrollment_id: v.enrollment_id,
          class_id: classId,
          student_id: v.student_id,
          action,
          previous_score: v.previous?.score ?? null,
          new_score: v.score,
          previous_grade: normalizeResultGrade(v.previous?.grade),
          new_grade: normalizeResultGrade(v.grade),
          previous_attendance_rate: v.previous?.attendance_rate ?? null,
          new_attendance_rate: v.attendance_rate,
          previous_passed: v.previous?.passed ?? null,
          new_passed: v.passed,
          previous_finalized_at: v.previous?.finalized_at ?? null,
          new_finalized_at: newFinalizedAt,
          previous_note: v.previous?.note ?? null,
          new_note: v.note,
          actor_id: actor?.id ?? null,
          actor_email: actor?.email ?? null,
        });
      } catch {
        // History RLS historically checked training.results.manage (plural) which
        // is not in the permission catalog. Do not roll back a successful result write.
      }

      let certificateId: string | null = null;
      if (v.passed && newFinalizedAt) {
        const certRepo = getRepositories().trainingCertificate;
        const existingCerts = await certRepo.listByEnrollments([v.enrollment_id]);
        const live = existingCerts.find((c) => c.status === "ISSUED" || c.status === "ACTIVE");
        if (live) {
          certificateId = live.id;
        } else {
          try {
            certificateId = await certRepo.issueCertificate({ enrollmentId: v.enrollment_id });
          } catch (e) {
            const msg = e && typeof e === "object" && "message" in e ? String(e.message) : "";
            if (!/duplicate key|23505/i.test(msg)) {
              throw new Error(
                "Đã lưu kết quả nhưng chưa cấp được chứng nhận: " + (msg || "thiếu quyền cấp chứng nhận"),
              );
            }
          }
        }
      }
      return { resultId, certificateId };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["training", "class-results", tenantId, classId] });
      qc.invalidateQueries({ queryKey: qk.results(tenantId) });
      qc.invalidateQueries({ queryKey: ["training", "results-history"] });
      qc.invalidateQueries({ queryKey: qk.certs(tenantId) });
    },
  });
}

export function useDeleteResult(
  tenantId: string | null,
  classId: string | null,
  actor?: { id: string | null; email: string },
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: {
      result_id: string;
      enrollment_id: string;
      student_id: string;
      previous: {
        score: number | null;
        grade: ResultGrade | null;
        attendance_rate: number | null;
        passed: boolean;
        note: string | null;
        finalized_at: string | null;
      };
    }) => {
      if (!tenantId || !classId) throw new Error("Thiếu tenant/lớp");
      const repo = getRepositories().trainingResult;
      await repo.deleteResult(v.result_id);
      try {
        await repo.insertHistory({
          tenant_id: tenantId,
          result_id: null,
          enrollment_id: v.enrollment_id,
          class_id: classId,
          student_id: v.student_id,
          action: "deleted",
          previous_score: v.previous.score,
          new_score: null,
          previous_grade: v.previous.grade,
          new_grade: null,
          previous_attendance_rate: v.previous.attendance_rate,
          new_attendance_rate: null,
          previous_passed: v.previous.passed,
          new_passed: null,
          previous_finalized_at: v.previous.finalized_at,
          new_finalized_at: null,
          previous_note: v.previous.note,
          new_note: null,
          actor_id: actor?.id ?? null,
          actor_email: actor?.email ?? null,
        });
      } catch {
        /* history write is best-effort — see useSaveResult */
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["training", "class-results", tenantId, classId] });
      qc.invalidateQueries({ queryKey: qk.results(tenantId) });
      qc.invalidateQueries({ queryKey: ["training", "results-history"] });
    },
  });
}

export function useResultsHistory(params: { classId: string | null; enrollmentId: string | null }) {
  return useQuery({
    queryKey: ["training", "results-history", params.classId, params.enrollmentId],
    enabled: !!params.classId,
    queryFn: async () => {
      const rows = await getRepositories().trainingResult.listHistory({
        classId: params.classId!,
        enrollmentId: params.enrollmentId,
      });
      return rows as unknown as ResultsHistoryRow[];
    },
  });
}

// ============ CERTIFICATES CRUD ============
export function useIssueCertificate(tenantId: string | null, classId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      enrollment_id,
      expire_at,
    }: {
      enrollment_id: string;
      expire_at?: string | null;
    }) =>
      getRepositories().trainingCertificate.issueCertificate({
        enrollmentId: enrollment_id,
        expireAt: expire_at,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.certs(tenantId) });
      qc.invalidateQueries({ queryKey: ["training", "class-results", tenantId, classId] });
    },
  });
}

export function useRevokeCertificate(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      await getRepositories().trainingCertificate.revokeCertificate({ id, reason });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.certs(tenantId) }),
  });
}

export type CertHistoryEvent = {
  id: string;
  certificate_id: string;
  event_type: "ISSUED" | "UPDATED" | "REVOKED" | "RESTORED" | "EXPIRED";
  from_status: string | null;
  to_status: string | null;
  reason: string | null;
  changed_by: string | null;
  changed_by_name: string | null;
  changed_at: string;
  snapshot: Record<string, unknown>;
};

export function useCertificateHistory(certificateId: string | null) {
  return useQuery({
    queryKey: ["training", "cert-history", certificateId],
    enabled: !!certificateId,
    queryFn: async (): Promise<CertHistoryEvent[]> => {
      const repos = getRepositories();
      const rows = await repos.trainingCertificate.listHistory(certificateId!);
      const ids = Array.from(new Set(rows.map((r) => r.changed_by).filter(Boolean))) as string[];
      let nameMap = new Map<string, string>();
      if (ids.length) {
        const profs = await repos.identityAdmin.listProfilesByAuthUserIds(ids);
        nameMap = new Map(
          profs.map((p) => [
            p.auth_user_id,
            p.full_name ?? p.display_name ?? p.email_normalized ?? p.auth_user_id,
          ]),
        );
      }
      return rows.map((r) => ({
        id: r.id,
        certificate_id: r.certificate_id,
        event_type: r.event_type as CertHistoryEvent["event_type"],
        from_status: r.from_status,
        to_status: r.to_status,
        reason: r.reason,
        changed_by: r.changed_by,
        changed_by_name: r.changed_by ? (nameMap.get(r.changed_by) ?? null) : null,
        changed_at: r.changed_at,
        snapshot: r.snapshot,
      }));
    },
  });
}
