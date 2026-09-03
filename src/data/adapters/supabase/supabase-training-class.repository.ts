import { supabaseClient } from "@/data/client/supabase-client";
import { normalizeClassOrCourseCode } from "@/features/training/code-formatter";
import type {
  ClassLecturerAssignInput,
  ClassLecturerAssignmentRecord,
  ClassLecturerRole,
  TrainingClassInsertInput,
  TrainingCourseInsertInput,
  TrainingCourseRecord,
  TrainingCourseUpdateInput,
  TrainingClassRecord,
  TrainingClassRepository,
  TrainingClassUpdateInput,
  TrainingLecturerInsertInput,
  TrainingLecturerRecord,
  TrainingLecturerUpdateInput,
  TrainingSessionRecord,
  TrainingSessionUpsertInput,
} from "@/data/contracts/training-class-repository";

const COURSE_COLUMNS = "id,tenant_id,code,name,description,status,start_date,end_date,note";
const CLASS_COLUMNS =
  "id,tenant_id,course_id,code,name,description,mode,status,total_hours,total_sessions,quota,start_date,end_date,location,facility_id,specialty_code,min_quota,schedule_note,registration_deadline,required_documents,tuition_fee,public_registration,lead_lecturer_id,contract_template_id,certificate_template_id";
const LECTURER_COLUMNS =
  "id,tenant_id,code,full_name,title,specialty,email,phone,status,facility_id";
const SESSION_COLUMNS =
  "id,tenant_id,class_id,lecturer_id,facility_id,session_no,title,location,start_at,end_at,status,notes," +
  "class:training_classes(code,name)," +
  "lecturer:training_lecturers(code,full_name)," +
  "facility:facilities(name)";

function courseUpdateRow(patch: TrainingCourseUpdateInput): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.code !== undefined) row.code = patch.code;
  if (patch.name !== undefined) row.name = patch.name;
  if (patch.description !== undefined) row.description = patch.description || null;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.start_date !== undefined) row.start_date = patch.start_date || null;
  if (patch.end_date !== undefined) row.end_date = patch.end_date || null;
  if (patch.note !== undefined) row.note = patch.note || null;
  return row;
}

function classUpdateRow(patch: TrainingClassUpdateInput): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.course_id !== undefined) row.course_id = patch.course_id || null;
  if (patch.code !== undefined) row.code = normalizeClassOrCourseCode(patch.code, "LOP");
  if (patch.name !== undefined) row.name = patch.name.trim();
  if (patch.description !== undefined) row.description = patch.description ?? null;
  if (patch.mode !== undefined) row.mode = patch.mode;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.total_hours !== undefined) row.total_hours = Number(patch.total_hours);
  if (patch.total_sessions !== undefined) row.total_sessions = Number(patch.total_sessions);
  if (patch.quota !== undefined) row.quota = Number(patch.quota);
  if (patch.start_date !== undefined) row.start_date = patch.start_date ?? null;
  if (patch.end_date !== undefined) row.end_date = patch.end_date ?? null;
  if (patch.location !== undefined) row.location = patch.location ?? null;
  if (patch.specialty_code !== undefined) row.specialty_code = patch.specialty_code || null;
  if (patch.min_quota !== undefined) row.min_quota = Number(patch.min_quota);
  if (patch.schedule_note !== undefined) row.schedule_note = patch.schedule_note || null;
  if (patch.registration_deadline !== undefined)
    row.registration_deadline = patch.registration_deadline || null;
  if (patch.required_documents !== undefined)
    row.required_documents = patch.required_documents ?? [];
  if (patch.tuition_fee !== undefined) row.tuition_fee = Number(patch.tuition_fee);
  if (patch.public_registration !== undefined)
    row.public_registration = Boolean(patch.public_registration);
  if (patch.lead_lecturer_id !== undefined) row.lead_lecturer_id = patch.lead_lecturer_id || null;
  if (patch.contract_template_id !== undefined)
    row.contract_template_id = patch.contract_template_id || null;
  if (patch.certificate_template_id !== undefined)
    row.certificate_template_id = patch.certificate_template_id || null;
  return row;
}

function lecturerUpdateRow(patch: TrainingLecturerUpdateInput): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (patch.code !== undefined) row.code = patch.code;
  if (patch.full_name !== undefined) row.full_name = patch.full_name;
  if (patch.title !== undefined) row.title = patch.title ?? null;
  if (patch.specialty !== undefined) row.specialty = patch.specialty ?? null;
  if (patch.email !== undefined) row.email = patch.email ?? null;
  if (patch.phone !== undefined) row.phone = patch.phone ?? null;
  if (patch.status !== undefined) row.status = patch.status;
  return row;
}

export function createSupabaseTrainingClassRepository(): TrainingClassRepository {
  return {
    // ---------- Courses ----------
    async listCourses(tenantId) {
      const { data, error } = await supabaseClient
        .from("training_courses")
        .select(COURSE_COLUMNS)
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as TrainingCourseRecord[];
    },
    async insertCourse(tenantId, v: TrainingCourseInsertInput) {
      const { error } = await supabaseClient.from("training_courses").insert({
        tenant_id: tenantId,
        code: normalizeClassOrCourseCode(v.code, "K"),
        name: v.name.trim(),
        description: v.description || null,
        status: v.status ?? "DRAFT",
        start_date: v.start_date || null,
        end_date: v.end_date || null,
        note: v.note || null,
      } as never);
      if (error) throw error;
    },
    async updateCourse(id, patch) {
      const row = courseUpdateRow(patch);
      if (Object.keys(row).length === 0) return;
      const { error } = await supabaseClient
        .from("training_courses")
        .update(row as never)
        .eq("id", id);
      if (error) throw error;
    },
    async deleteCourse(id) {
      const { error } = await supabaseClient.from("training_courses").delete().eq("id", id);
      if (error) throw error;
    },

    // ---------- Classes ----------
    async listClasses(tenantId) {
      const { data, error } = await supabaseClient
        .from("training_classes")
        .select(CLASS_COLUMNS)
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TrainingClassRecord[];
    },
    async getClassById(id) {
      const { data, error } = await supabaseClient
        .from("training_classes")
        .select(CLASS_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as TrainingClassRecord | null) ?? null;
    },
    async insertClass(tenantId, v: TrainingClassInsertInput) {
      const { error } = await supabaseClient.from("training_classes").insert({
        tenant_id: tenantId,
        course_id: v.course_id || null,
        code: normalizeClassOrCourseCode(v.code, "LOP"),
        name: v.name.trim(),
        description: v.description ?? null,
        mode: v.mode ?? "IN_PERSON",
        status: v.status ?? "DRAFT",
        total_hours: Number(v.total_hours ?? 0),
        total_sessions: Number(v.total_sessions ?? 0),
        quota: Number(v.quota ?? 0),
        start_date: v.start_date ?? null,
        end_date: v.end_date ?? null,
        location: v.location ?? null,
        specialty_code: v.specialty_code || null,
        min_quota: Number(v.min_quota ?? 0),
        schedule_note: v.schedule_note || null,
        registration_deadline: v.registration_deadline || null,
        required_documents: v.required_documents ?? [],
        tuition_fee: Number(v.tuition_fee ?? 0),
        public_registration: v.public_registration ?? false,
        lead_lecturer_id: v.lead_lecturer_id || null,
        contract_template_id: v.contract_template_id || null,
        certificate_template_id: v.certificate_template_id || null,
      });
      if (error) throw error;
    },
    async updateClass(id, patch) {
      const row = classUpdateRow(patch);
      if (Object.keys(row).length === 0) return;
      const { error } = await supabaseClient
        .from("training_classes")
        .update(row as never)
        .eq("id", id);
      if (error) throw error;
    },
    async deleteClass(id) {
      const { error } = await supabaseClient.from("training_classes").delete().eq("id", id);
      if (error) throw error;
    },

    // ---------- Lecturers ----------
    async listLecturers(tenantId) {
      const { data, error } = await supabaseClient
        .from("training_lecturers")
        .select(LECTURER_COLUMNS)
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as TrainingLecturerRecord[];
    },
    async getLecturerById(id) {
      const { data, error } = await supabaseClient
        .from("training_lecturers")
        .select(LECTURER_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as TrainingLecturerRecord | null) ?? null;
    },
    async insertLecturer(tenantId, v: TrainingLecturerInsertInput) {
      const { error } = await supabaseClient.from("training_lecturers").insert({
        tenant_id: tenantId,
        code: v.code,
        full_name: v.full_name,
        title: v.title ?? null,
        specialty: v.specialty ?? null,
        email: v.email ?? null,
        phone: v.phone ?? null,
        status: v.status ?? "ACTIVE",
      });
      if (error) throw error;
    },
    async updateLecturer(id, patch) {
      const row = lecturerUpdateRow(patch);
      if (Object.keys(row).length === 0) return;
      const { error } = await supabaseClient
        .from("training_lecturers")
        .update(row as never)
        .eq("id", id);
      if (error) throw error;
    },
    async deleteLecturer(id) {
      const { error } = await supabaseClient.from("training_lecturers").delete().eq("id", id);
      if (error) throw error;
    },

    // ---------- Class lecturers ----------
    async listClassLecturers(tenantId, classId) {
      const { data, error } = await supabaseClient
        .from("training_class_lecturers")
        .select(
          `id, class_id, lecturer_id, role,
          training_lecturers!inner ( code, full_name, title, specialty )`,
        )
        .eq("tenant_id", tenantId)
        .eq("class_id", classId);
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => ({
        id: r.id as string,
        class_id: r.class_id as string,
        lecturer_id: r.lecturer_id as string,
        role: r.role as ClassLecturerRole,
        lecturer: r.training_lecturers as ClassLecturerAssignmentRecord["lecturer"],
      }));
    },
    async listLecturerAssignments(tenantId, lecturerId) {
      const { data, error } = await supabaseClient
        .from("training_class_lecturers")
        .select(
          `id, role,
          training_classes!inner ( id, code, name, status, start_date, end_date, total_hours )`,
        )
        .eq("tenant_id", tenantId)
        .eq("lecturer_id", lecturerId);
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => ({
        id: r.id as string,
        role: r.role as ClassLecturerRole,
        class: r.training_classes as {
          id: string;
          code: string;
          name: string;
          status: "DRAFT" | "OPEN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
          start_date: string | null;
          end_date: string | null;
          total_hours: number;
        },
      }));
    },
    async listLecturerTeachingHours(tenantId) {
      const { data, error } = await supabaseClient
        .from("training_class_lecturers")
        .select(
          `lecturer_id,
          training_classes!inner ( total_hours, status )`,
        )
        .eq("tenant_id", tenantId);
      if (error) throw error;
      const agg = new Map<
        string,
        { lecturer_id: string; total_hours: number; completed_hours: number; class_count: number }
      >();
      for (const r of (data ?? []) as Record<string, unknown>[]) {
        const lid = r.lecturer_id as string;
        const cls = r.training_classes as { total_hours: number; status: string } | null;
        const hours = Number(cls?.total_hours ?? 0);
        const entry = agg.get(lid) ?? {
          lecturer_id: lid,
          total_hours: 0,
          completed_hours: 0,
          class_count: 0,
        };
        entry.total_hours += hours;
        if (cls?.status === "COMPLETED") entry.completed_hours += hours;
        entry.class_count += 1;
        agg.set(lid, entry);
      }
      return Array.from(agg.values());
    },
    async assignLecturer(tenantId, input: ClassLecturerAssignInput) {
      const { error } = await supabaseClient.from("training_class_lecturers").insert({
        tenant_id: tenantId,
        class_id: input.classId,
        lecturer_id: input.lecturerId,
        role: input.role,
      });
      if (error) throw error;
    },
    async updateClassLecturerRole(id, role) {
      const { error } = await supabaseClient
        .from("training_class_lecturers")
        .update({ role } as never)
        .eq("id", id);
      if (error) throw error;
    },
    async unassignLecturer(id) {
      const { error } = await supabaseClient.from("training_class_lecturers").delete().eq("id", id);
      if (error) throw error;
    },

    // ---------- Sessions ----------
    async listSessions(tenantId, classId) {
      let q = supabaseClient
        .from("training_sessions")
        .select(SESSION_COLUMNS)
        .eq("tenant_id", tenantId)
        .order("start_at", { ascending: true });
      if (classId) q = q.eq("class_id", classId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as TrainingSessionRecord[];
    },
    async getSessionById(id) {
      const { data, error } = await supabaseClient
        .from("training_sessions")
        .select(SESSION_COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as TrainingSessionRecord | null) ?? null;
    },
    async upsertSession(tenantId, v: TrainingSessionUpsertInput) {
      const payload = {
        tenant_id: tenantId,
        class_id: v.class_id,
        lecturer_id: v.lecturer_id,
        facility_id: v.facility_id,
        session_no: v.session_no,
        title: v.title,
        location: v.location,
        start_at: v.start_at,
        end_at: v.end_at,
        status: v.status,
        notes: v.notes,
      };
      if (v.id) {
        const { error } = await supabaseClient
          .from("training_sessions")
          .update(payload as never)
          .eq("id", v.id);
        if (error) throw error;
      } else {
        const { error } = await supabaseClient.from("training_sessions").insert(payload);
        if (error) throw error;
      }
    },
    async deleteSession(id) {
      const { error } = await supabaseClient.from("training_sessions").delete().eq("id", id);
      if (error) throw error;
    },
  };
}
