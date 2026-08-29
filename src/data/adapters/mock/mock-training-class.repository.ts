import type {
  ClassLecturerAssignmentRecord,
  TrainingClassRecord,
  TrainingClassRepository,
  TrainingCourseRecord,
  TrainingClassUpdateInput,
  TrainingLecturerRecord,
  TrainingLecturerUpdateInput,
  TrainingSessionRecord,
} from "@/data/contracts/training-class-repository";

function applyClassPatch(row: TrainingClassRecord, patch: TrainingClassUpdateInput): TrainingClassRecord {
  return {
    ...row,
    ...(patch.course_id !== undefined ? { course_id: patch.course_id ?? null } : {}),
    ...(patch.code !== undefined ? { code: patch.code } : {}),
    ...(patch.name !== undefined ? { name: patch.name } : {}),
    ...(patch.description !== undefined ? { description: patch.description ?? null } : {}),
    ...(patch.mode !== undefined ? { mode: patch.mode } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.total_hours !== undefined ? { total_hours: Number(patch.total_hours) } : {}),
    ...(patch.total_sessions !== undefined ? { total_sessions: Number(patch.total_sessions) } : {}),
    ...(patch.quota !== undefined ? { quota: Number(patch.quota) } : {}),
    ...(patch.start_date !== undefined ? { start_date: patch.start_date ?? null } : {}),
    ...(patch.end_date !== undefined ? { end_date: patch.end_date ?? null } : {}),
    ...(patch.location !== undefined ? { location: patch.location ?? null } : {}),
    ...(patch.specialty_code !== undefined
      ? { specialty_code: patch.specialty_code ?? null }
      : {}),
    ...(patch.min_quota !== undefined ? { min_quota: Number(patch.min_quota) } : {}),
    ...(patch.schedule_note !== undefined ? { schedule_note: patch.schedule_note ?? null } : {}),
    ...(patch.registration_deadline !== undefined
      ? { registration_deadline: patch.registration_deadline ?? null }
      : {}),
    ...(patch.required_documents !== undefined
      ? { required_documents: patch.required_documents ?? [] }
      : {}),
    ...(patch.tuition_fee !== undefined ? { tuition_fee: Number(patch.tuition_fee) } : {}),
    ...(patch.public_registration !== undefined
      ? { public_registration: Boolean(patch.public_registration) }
      : {}),
    ...(patch.lead_lecturer_id !== undefined
      ? { lead_lecturer_id: patch.lead_lecturer_id ?? null }
      : {}),
    ...(patch.contract_template_id !== undefined
      ? { contract_template_id: patch.contract_template_id ?? null }
      : {}),
    ...(patch.certificate_template_id !== undefined
      ? { certificate_template_id: patch.certificate_template_id ?? null }
      : {}),
  };
}

function applyLecturerPatch(
  row: TrainingLecturerRecord,
  patch: TrainingLecturerUpdateInput,
): TrainingLecturerRecord {
  return {
    ...row,
    ...(patch.code !== undefined ? { code: patch.code } : {}),
    ...(patch.full_name !== undefined ? { full_name: patch.full_name } : {}),
    ...(patch.title !== undefined ? { title: patch.title ?? null } : {}),
    ...(patch.specialty !== undefined ? { specialty: patch.specialty ?? null } : {}),
    ...(patch.email !== undefined ? { email: patch.email ?? null } : {}),
    ...(patch.phone !== undefined ? { phone: patch.phone ?? null } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
  };
}

const SEED_TENANT = "b1000000-0000-0000-0000-000000000001";

const SEED_COURSES: { course: TrainingCourseRecord; classes: Omit<TrainingClassRecord, "id" | "tenant_id" | "course_id">[] }[] = [
  {
    course: {
      id: "crs-bs-001",
      tenant_id: SEED_TENANT,
      code: "K-BS-2026",
      name: "Khóa đào tạo Bác sĩ chuyên khoa & Lâm sàng",
      description: "Chương trình đào tạo Bác sĩ chuyên khoa thực hành lâm sàng (Đơn giá chuẩn: 3.000.000 đ/tháng).",
      status: "OPEN",
      start_date: "2026-09-01",
      end_date: "2027-05-31",
      note: null,
    },
    classes: [
      {
        code: "BS-NHIETDOI-09T",
        name: "Bác sĩ thực hành chuyên khoa Bệnh Nhiệt đới (09 tháng)",
        description: "Thực hành lâm sàng 9 tháng dành cho Bác sĩ",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 324,
        total_sessions: 108,
        quota: 25,
        start_date: "2026-09-01",
        end_date: "2027-05-31",
        location: "Khoa Bệnh Nhiệt đới & Lâm sàng chuyên sâu",
        facility_id: null,
        specialty_code: "NTD",
        min_quota: 10,
        schedule_note: "Thực hành toàn thời gian các ngày trong tuần",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 27000000, // 3.000.000 x 9
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
      {
        code: "BS-SABUNG-06T",
        name: "Siêu âm bụng tổng quát thực hành cho Bác sĩ (06 tháng)",
        description: "Kỹ thuật siêu âm bụng thực hành cho Bác sĩ",
        mode: "HYBRID",
        status: "OPEN",
        total_hours: 240,
        total_sessions: 80,
        quota: 25,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        location: "Khoa Chẩn đoán hình ảnh & Trung tâm mô phỏng",
        facility_id: null,
        specialty_code: "CDHA",
        min_quota: 10,
        schedule_note: "Lý thuyết Online (Thứ 3, 5) & Thực hành Trực tiếp (Chủ nhật)",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 18000000, // 3.000.000 x 6
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
      {
        code: "BS-NOISOIKHOP-03T",
        name: "Phẫu thuật nội soi khớp cơ bản cho Bác sĩ (03 tháng)",
        description: "Phẫu thuật nội soi khớp cơ bản",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 108,
        total_sessions: 36,
        quota: 20,
        start_date: "2026-09-01",
        end_date: "2026-11-30",
        location: "Phòng mổ Thực nghiệm Chấn thương Chỉnh hình",
        facility_id: null,
        specialty_code: "CTCH",
        min_quota: 8,
        schedule_note: "Thứ 6 & Thứ 7 hàng tuần (08:00 - 17:00)",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 9000000, // 3.000.000 x 3
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
    ],
  },
  {
    course: {
      id: "crs-dd-002",
      tenant_id: SEED_TENANT,
      code: "K-DD-2026",
      name: "Khóa đào tạo Điều dưỡng, Y sĩ & Kỹ thuật viên",
      description: "Chương trình đào tạo kỹ thuật chuyên khoa cho Điều dưỡng, Y sĩ, KTV (Đơn giá chuẩn: 2.000.000 đ/tháng).",
      status: "OPEN",
      start_date: "2026-09-01",
      end_date: "2027-05-31",
      note: null,
    },
    classes: [
      {
        code: "DD-GMHS-06T",
        name: "Kỹ thuật Gây mê hồi sức chuyên khoa Điều dưỡng (06 tháng)",
        description: "Gây mê hồi sức cho Điều dưỡng 6 tháng",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 216,
        total_sessions: 72,
        quota: 30,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        location: "Khoa Phẫu thuật - Gây mê hồi sức",
        facility_id: null,
        specialty_code: "GMHS",
        min_quota: 15,
        schedule_note: "Các ngày trong tuần theo ca kíp bệnh viện",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 12000000, // 2.000.000 x 6
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
      {
        code: "DD-GMHS-09T",
        name: "Gây mê hồi sức chuyên sâu cho Điều dưỡng đa khoa (09 tháng)",
        description: "Gây mê hồi sức chuyên sâu 9 tháng",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 324,
        total_sessions: 108,
        quota: 20,
        start_date: "2026-09-01",
        end_date: "2027-05-31",
        location: "Trung tâm Gây mê Hồi sức & Cấp cứu",
        facility_id: null,
        specialty_code: "GMHS",
        min_quota: 10,
        schedule_note: "Thực hành luân phiên các chuyên khoa ngoại",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 18000000, // 2.000.000 x 9
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
      {
        code: "DD-BOBOT-03T",
        name: "Kỹ thuật bó bột & Bất động gãy xương cho Điều dưỡng (03 tháng)",
        description: "Kỹ thuật bó bột thực hành 3 tháng",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 108,
        total_sessions: 36,
        quota: 35,
        start_date: "2026-09-01",
        end_date: "2026-11-30",
        location: "Phòng Bột - Khoa Khám bệnh & Cấp cứu",
        facility_id: null,
        specialty_code: "CTCH",
        min_quota: 15,
        schedule_note: "Tối Thứ 2, 4, 6 (18:00 - 20:30)",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 6000000, // 2.000.000 x 3
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
      {
        code: "DD-RESIN-01T",
        name: "Kỹ thuật lọc máu hấp phụ bằng quả lọc Resin (01 tháng)",
        description: "Lọc máu hấp phụ quả Resin 1 tháng",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 36,
        total_sessions: 12,
        quota: 20,
        start_date: "2026-09-01",
        end_date: "2026-09-30",
        location: "Khoa Thận nhân tạo & Lọc máu",
        facility_id: null,
        specialty_code: "TNT",
        min_quota: 10,
        schedule_note: "Thứ 7 & Chủ nhật (08:00 - 16:30)",
        registration_deadline: "2026-08-25",
        required_documents: [],
        tuition_fee: 2000000, // 2.000.000 x 1
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
    ],
  },
  {
    course: {
      id: "crs-th-003",
      tenant_id: SEED_TENANT,
      code: "K-TH-2026",
      name: "Khóa đào tạo Thực hành lâm sàng & Can thiệp đa chuyên khoa",
      description: "Chương trình thực hành lâm sàng cấp chứng chỉ (Bác sĩ 3tr/tháng - Điều dưỡng 2tr/tháng).",
      status: "OPEN",
      start_date: "2026-09-01",
      end_date: "2027-08-31",
      note: null,
    },
    classes: [
      {
        code: "BS-TIMMACH-12T",
        name: "Can thiệp tim mạch & Hồi sức tim mạch cơ bản (12 tháng)",
        description: "Can thiệp tim mạch 12 tháng",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 432,
        total_sessions: 144,
        quota: 15,
        start_date: "2026-09-01",
        end_date: "2027-08-31",
        location: "Phòng Can thiệp Tim mạch (Cathlab) & Hồi sức Tim mạch",
        facility_id: null,
        specialty_code: "TM",
        min_quota: 5,
        schedule_note: "Trực ca và can thiệp thực tế tại phòng Cathlab",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 36000000, // 3.000.000 x 12
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
      {
        code: "BS-NGOAITQ-06T",
        name: "Bác sĩ thực hành chuyên khoa Ngoại Tổng quát (06 tháng)",
        description: "Thực hành Ngoại tổng quát 6 tháng",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 240,
        total_sessions: 80,
        quota: 20,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        location: "Khoa Ngoại Tổng quát & Nhà mổ",
        facility_id: null,
        specialty_code: "NTQ",
        min_quota: 8,
        schedule_note: "Thực hành phụ mổ và chăm sóc hậu phẫu",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 18000000, // 3.000.000 x 6
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
      {
        code: "DD-PHCN-06T",
        name: "Kỹ thuật vật lý trị liệu & Phục hồi chức năng (06 tháng)",
        description: "Kỹ thuật PHCN và VLTL 6 tháng",
        mode: "IN_PERSON",
        status: "OPEN",
        total_hours: 216,
        total_sessions: 72,
        quota: 30,
        start_date: "2026-09-01",
        end_date: "2027-02-28",
        location: "Khoa Phục hồi chức năng & Y học cổ truyền",
        facility_id: null,
        specialty_code: "PHCN",
        min_quota: 15,
        schedule_note: "Thực hành kỹ thuật kéo giãn, điện trị liệu và vận động",
        registration_deadline: "2026-08-30",
        required_documents: [],
        tuition_fee: 12000000, // 2.000.000 x 6
        public_registration: true,
        lead_lecturer_id: null,
        contract_template_id: null,
        certificate_template_id: null,
      },
    ],
  },
];

export function createMockTrainingClassRepository(
  externalClasses?: TrainingClassRecord[],
): TrainingClassRepository {
  const classes: TrainingClassRecord[] = externalClasses ?? [];
  const lecturers: TrainingLecturerRecord[] = [];
  const assignments: ClassLecturerAssignmentRecord[] = [];
  const sessions: TrainingSessionRecord[] = [];
  const courses: TrainingCourseRecord[] = [];
  const tenantOf = new Map<string, string>(); // classId → tenantId

  // Khởi tạo 4 khoá & 5 lớp học mẫu
  for (const item of SEED_COURSES) {
    courses.push(item.course);
    for (const cl of item.classes) {
      const classId = `cls-${cl.code.toLowerCase()}`;
      classes.push({
        ...cl,
        id: classId,
        tenant_id: SEED_TENANT,
        course_id: item.course.id,
      });
      tenantOf.set(classId, SEED_TENANT);
    }
  }

  return {
    async listCourses(t) {
      return courses.filter((c) => !t || c.tenant_id === t || c.tenant_id === SEED_TENANT);
    },
    async insertCourse(t, v) {
      courses.push({
        id: crypto.randomUUID(),
        tenant_id: t,
        code: v.code,
        name: v.name,
        description: v.description ?? null,
        status: v.status ?? "DRAFT",
        start_date: v.start_date ?? null,
        end_date: v.end_date ?? null,
        note: v.note ?? null,
      });
    },
    async updateCourse(id, patch) {
      const i = courses.findIndex((c) => c.id === id);
      if (i >= 0) courses[i] = { ...courses[i], ...patch } as TrainingCourseRecord;
    },
    async deleteCourse(id) {
      const i = courses.findIndex((c) => c.id === id);
      if (i >= 0) courses.splice(i, 1);
    },
    async listClasses(t) {
      return classes.filter((c) => !t || c.tenant_id === t || c.tenant_id === SEED_TENANT);
    },
    async getClassById(id) {
      return classes.find((c) => c.id === id) ?? null;
    },
    async insertClass(t, v) {
      const id = crypto.randomUUID();
      classes.push({
        id,
        tenant_id: t,
        course_id: v.course_id ?? null,
        code: v.code,
        name: v.name,
        description: v.description ?? null,
        mode: v.mode ?? "IN_PERSON",
        status: v.status ?? "DRAFT",
        total_hours: Number(v.total_hours ?? 0),
        total_sessions: Number(v.total_sessions ?? 0),
        quota: Number(v.quota ?? 0),
        start_date: v.start_date ?? null,
        end_date: v.end_date ?? null,
        location: v.location ?? null,
        facility_id: null,
        specialty_code: v.specialty_code ?? null,
        min_quota: Number(v.min_quota ?? 0),
        schedule_note: v.schedule_note ?? null,
        registration_deadline: v.registration_deadline ?? null,
        required_documents: v.required_documents ?? [],
        tuition_fee: Number(v.tuition_fee ?? 0),
        public_registration: v.public_registration ?? false,
        lead_lecturer_id: v.lead_lecturer_id ?? null,
        contract_template_id: v.contract_template_id ?? null,
        certificate_template_id: v.certificate_template_id ?? null,
      });
      tenantOf.set(id, t);
    },
    async updateClass(id, patch) {
      const i = classes.findIndex((c) => c.id === id);
      if (i >= 0) classes[i] = applyClassPatch(classes[i], patch);
    },
    async deleteClass(id) {
      const i = classes.findIndex((c) => c.id === id);
      if (i >= 0) classes.splice(i, 1);
    },

    async listLecturers(t) {
      return lecturers.filter((l) => l.tenant_id === t);
    },
    async getLecturerById(id) {
      return lecturers.find((l) => l.id === id) ?? null;
    },
    async insertLecturer(t, v) {
      lecturers.push({
        id: crypto.randomUUID(),
        tenant_id: t,
        code: v.code,
        full_name: v.full_name,
        title: v.title ?? null,
        specialty: v.specialty ?? null,
        email: v.email ?? null,
        phone: v.phone ?? null,
        status: v.status ?? "ACTIVE",
        facility_id: null,
      });
    },
    async updateLecturer(id, patch) {
      const i = lecturers.findIndex((l) => l.id === id);
      if (i >= 0) lecturers[i] = applyLecturerPatch(lecturers[i], patch);
    },
    async deleteLecturer(id) {
      const i = lecturers.findIndex((l) => l.id === id);
      if (i >= 0) lecturers.splice(i, 1);
    },

    async listClassLecturers(_t, classId) {
      return assignments.filter((a) => a.class_id === classId);
    },
    async listLecturerAssignments(_t, lecturerId) {
      return assignments
        .filter((a) => a.lecturer_id === lecturerId)
        .map((a) => {
          const cls = classes.find((c) => c.id === a.class_id);
          return {
            id: a.id,
            role: a.role,
            class: {
              id: cls?.id ?? a.class_id,
              code: cls?.code ?? "",
              name: cls?.name ?? "",
              status: cls?.status ?? "DRAFT",
              start_date: cls?.start_date ?? null,
              end_date: cls?.end_date ?? null,
              total_hours: cls?.total_hours ?? 0,
            },
          };
        });
    },
    async listLecturerTeachingHours(t) {
      const agg = new Map<
        string,
        { lecturer_id: string; total_hours: number; completed_hours: number; class_count: number }
      >();
      for (const a of assignments) {
        const cls = classes.find((c) => c.id === a.class_id);
        if (!cls || cls.tenant_id !== t) continue;
        const hours = Number(cls.total_hours ?? 0);
        const e = agg.get(a.lecturer_id) ?? {
          lecturer_id: a.lecturer_id,
          total_hours: 0,
          completed_hours: 0,
          class_count: 0,
        };
        e.total_hours += hours;
        if (cls.status === "COMPLETED") e.completed_hours += hours;
        e.class_count += 1;
        agg.set(a.lecturer_id, e);
      }
      return Array.from(agg.values());
    },
    async assignLecturer(_t, input) {
      const lec = lecturers.find((l) => l.id === input.lecturerId);
      assignments.push({
        id: crypto.randomUUID(),
        class_id: input.classId,
        lecturer_id: input.lecturerId,
        role: input.role,
        lecturer: {
          code: lec?.code ?? "",
          full_name: lec?.full_name ?? "",
          title: lec?.title ?? null,
          specialty: lec?.specialty ?? null,
        },
      });
    },
    async updateClassLecturerRole(id, role) {
      const i = assignments.findIndex((a) => a.id === id);
      if (i >= 0) assignments[i] = { ...assignments[i], role };
    },
    async unassignLecturer(id) {
      const i = assignments.findIndex((a) => a.id === id);
      if (i >= 0) assignments.splice(i, 1);
    },

    async listSessions(t, classId) {
      return sessions.filter(
        (s) => s.tenant_id === t && (classId === null || s.class_id === classId),
      );
    },
    async getSessionById(id) {
      return sessions.find((s) => s.id === id) ?? null;
    },
    async upsertSession(t, v) {
      if (v.id) {
        const i = sessions.findIndex((s) => s.id === v.id);
        if (i >= 0) sessions[i] = { ...sessions[i], ...v, tenant_id: t } as TrainingSessionRecord;
      } else {
        sessions.push({
          id: crypto.randomUUID(),
          tenant_id: t,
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
          class: null,
          lecturer: null,
          facility: null,
        });
      }
    },
    async deleteSession(id) {
      const i = sessions.findIndex((s) => s.id === id);
      if (i >= 0) sessions.splice(i, 1);
    },
  };
}
