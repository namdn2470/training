import type {
  IdpRepository,
  IdpTemplateRecord,
  IdpTemplateItemRecord,
  IdpAssignmentRecord,
  IdpAssignmentItemRecord,
  IdpAssignmentWithTemplate,
  UpsertIdpTemplateInput,
  UpsertIdpTemplateItemInput,
  AssignIdpInput,
  IdpItemStatus,
} from "@/data/contracts/idp-repository";

export function createMockIdpRepository(): IdpRepository {
  const templates: IdpTemplateRecord[] = [];
  const items: IdpTemplateItemRecord[] = [];
  const assignments: IdpAssignmentRecord[] = [];
  const assignmentItems: IdpAssignmentItemRecord[] = [];
  const now = () => new Date().toISOString();

  function recalc(assignmentId: string): void {
    const rows = assignmentItems.filter((r) => r.assignment_id === assignmentId);
    const total = rows.length;
    const done = rows.filter((r) => r.status === "COMPLETED").length;
    const pct = total === 0 ? 0 : Math.floor((done * 100) / total);
    const a = assignments.find((x) => x.id === assignmentId);
    if (!a) return;
    a.progress_pct = pct;
    if (pct >= 100) a.status = "COMPLETED";
    else if (a.due_date && a.due_date < new Date().toISOString().slice(0, 10)) a.status = "OVERDUE";
    else a.status = "IN_PROGRESS";
    a.updated_at = now();
  }

  return {
    async listTemplates(tenantId) {
      return templates.filter((t) => t.tenant_id === tenantId);
    },
    async upsertTemplate(input: UpsertIdpTemplateInput) {
      if (input.id) {
        const idx = templates.findIndex((t) => t.id === input.id);
        if (idx < 0) return null;
        templates[idx] = {
          ...templates[idx],
          code: input.code,
          name: input.name,
          specialty: input.specialty ?? null,
          position: input.position ?? null,
          description: input.description ?? null,
          status: input.status ?? "ACTIVE",
          updated_at: now(),
        };
        return templates[idx];
      }
      const rec: IdpTemplateRecord = {
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        code: input.code,
        name: input.name,
        specialty: input.specialty ?? null,
        position: input.position ?? null,
        description: input.description ?? null,
        status: input.status ?? "ACTIVE",
        created_at: now(),
        updated_at: now(),
      };
      templates.push(rec);
      return rec;
    },
    async deleteTemplate(id) {
      const idx = templates.findIndex((t) => t.id === id);
      if (idx >= 0) templates.splice(idx, 1);
    },
    async listTemplateItems(templateId) {
      return items
        .filter((i) => i.template_id === templateId)
        .sort((a, b) => a.order_index - b.order_index);
    },
    async upsertTemplateItem(input: UpsertIdpTemplateItemInput) {
      if (input.id) {
        const idx = items.findIndex((i) => i.id === input.id);
        if (idx < 0) return null;
        items[idx] = {
          ...items[idx],
          ref_kind: input.ref_kind,
          ref_id: input.ref_id ?? null,
          ref_label: input.ref_label,
          required: input.required ?? true,
          due_months: input.due_months ?? 6,
          order_index: input.order_index ?? 0,
          updated_at: now(),
        };
        return items[idx];
      }
      const rec: IdpTemplateItemRecord = {
        id: crypto.randomUUID(),
        template_id: input.template_id,
        ref_kind: input.ref_kind,
        ref_id: input.ref_id ?? null,
        ref_label: input.ref_label,
        required: input.required ?? true,
        due_months: input.due_months ?? 6,
        order_index: input.order_index ?? 0,
        created_at: now(),
        updated_at: now(),
      };
      items.push(rec);
      return rec;
    },
    async deleteTemplateItem(id) {
      const idx = items.findIndex((i) => i.id === id);
      if (idx >= 0) items.splice(idx, 1);
    },
    async listAssignmentsForTenant(tenantId) {
      return assignments
        .filter((a) => a.tenant_id === tenantId)
        .map((a): IdpAssignmentWithTemplate => ({
          ...a,
          template: templates.find((t) => t.id === a.template_id),
        }));
    },
    async listAssignmentsForUser(userId) {
      return assignments
        .filter((a) => a.user_id === userId)
        .map((a): IdpAssignmentWithTemplate => ({
          ...a,
          template: templates.find((t) => t.id === a.template_id),
        }));
    },
    async listAssignmentItems(assignmentId) {
      return assignmentItems.filter((r) => r.assignment_id === assignmentId);
    },
    async createAssignment(input: AssignIdpInput) {
      const start = input.start_date ?? new Date().toISOString().slice(0, 10);
      const rec: IdpAssignmentRecord = {
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        user_id: input.user_id,
        template_id: input.template_id,
        start_date: start,
        due_date: input.due_date ?? null,
        status: "PENDING_APPROVAL",
        notes: input.notes ?? null,
        progress_pct: 0,
        created_by: null,
        approved_by: null,
        approved_at: null,
        rejected_by: null,
        rejected_at: null,
        rejection_reason: null,
        created_at: now(),
        updated_at: now(),
      };
      assignments.push(rec);
      const templateItems = items.filter((i) => i.template_id === input.template_id);
      for (const it of templateItems) {
        const due = new Date(start);
        due.setMonth(due.getMonth() + it.due_months);
        assignmentItems.push({
          id: crypto.randomUUID(),
          assignment_id: rec.id,
          template_item_id: it.id,
          status: "PENDING",
          due_date: due.toISOString().slice(0, 10),
          completed_at: null,
          source_enrollment_id: null,
          source_certificate_id: null,
          created_at: now(),
          updated_at: now(),
        });
      }
      return rec;
    },
    async approveAssignment(id, approverId) {
      const a = assignments.find((x) => x.id === id);
      if (!a || a.status !== "PENDING_APPROVAL") return;
      a.status = "IN_PROGRESS";
      a.approved_by = approverId;
      a.approved_at = now();
      a.updated_at = now();
      recalc(a.id);
    },
    async rejectAssignment(id, approverId, reason) {
      const a = assignments.find((x) => x.id === id);
      if (!a) return;
      a.status = "REJECTED";
      a.rejected_by = approverId;
      a.rejected_at = now();
      a.rejection_reason = reason;
      a.updated_at = now();
    },
    async updateItemStatus(id, status: IdpItemStatus) {
      const it = assignmentItems.find((x) => x.id === id);
      if (!it) return;
      it.status = status;
      it.completed_at = status === "COMPLETED" ? now() : null;
      it.updated_at = now();
      recalc(it.assignment_id);
    },
    async cancelAssignment(id) {
      const a = assignments.find((x) => x.id === id);
      if (a) {
        a.status = "CANCELLED";
        a.updated_at = now();
      }
    },
    async reportByDepartment(_tenantId) {
      return [];
    },
    async reportBySpecialty(_tenantId) {
      return [];
    },
  };
}
