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
import { supabaseClient } from "@/data/client/supabase-client";

export function createSupabaseIdpRepository(): IdpRepository {
  // Tables aren't in generated Database types — widen inside factory.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = () => supabaseClient as any;

  async function seedItemsForAssignment(
    assignmentId: string,
    templateId: string,
    startDate: string,
  ): Promise<void> {
    const { data: items, error } = await client()
      .from("idp_template_items")
      .select("id, due_months")
      .eq("template_id", templateId);
    if (error) throw error;
    const start = new Date(startDate);
    const rows = (items ?? []).map((it: { id: string; due_months: number }) => {
      const due = new Date(start);
      due.setMonth(due.getMonth() + (it.due_months ?? 6));
      return {
        assignment_id: assignmentId,
        template_item_id: it.id,
        status: "PENDING" as IdpItemStatus,
        due_date: due.toISOString().slice(0, 10),
      };
    });
    if (rows.length === 0) return;
    const { error: insertErr } = await client().from("idp_assignment_items").insert(rows);
    if (insertErr) throw insertErr;
  }

  return {
    async listTemplates(tenantId: string): Promise<IdpTemplateRecord[]> {
      const { data, error } = await client()
        .from("idp_templates")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as IdpTemplateRecord[];
    },

    async upsertTemplate(input: UpsertIdpTemplateInput): Promise<IdpTemplateRecord | null> {
      const payload = {
        tenant_id: input.tenant_id,
        code: input.code.trim(),
        name: input.name.trim(),
        specialty: input.specialty ?? null,
        position: input.position ?? null,
        description: input.description ?? null,
        status: input.status ?? "ACTIVE",
      };
      if (input.id) {
        const { data, error } = await client()
          .from("idp_templates")
          .update(payload)
          .eq("id", input.id)
          .select()
          .maybeSingle();
        if (error) throw error;
        return (data ?? null) as IdpTemplateRecord | null;
      }
      const { data, error } = await client()
        .from("idp_templates")
        .insert(payload)
        .select()
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as IdpTemplateRecord | null;
    },

    async deleteTemplate(id: string): Promise<void> {
      const { error } = await client().from("idp_templates").delete().eq("id", id);
      if (error) throw error;
    },

    async listTemplateItems(templateId: string): Promise<IdpTemplateItemRecord[]> {
      const { data, error } = await client()
        .from("idp_template_items")
        .select("*")
        .eq("template_id", templateId)
        .order("order_index", { ascending: true });
      if (error) throw error;
      return (data ?? []) as IdpTemplateItemRecord[];
    },

    async upsertTemplateItem(
      input: UpsertIdpTemplateItemInput,
    ): Promise<IdpTemplateItemRecord | null> {
      const payload = {
        template_id: input.template_id,
        ref_kind: input.ref_kind,
        ref_id: input.ref_id ?? null,
        ref_label: input.ref_label.trim(),
        required: input.required ?? true,
        due_months: input.due_months ?? 6,
        order_index: input.order_index ?? 0,
      };
      if (input.id) {
        const { data, error } = await client()
          .from("idp_template_items")
          .update(payload)
          .eq("id", input.id)
          .select()
          .maybeSingle();
        if (error) throw error;
        return (data ?? null) as IdpTemplateItemRecord | null;
      }
      const { data, error } = await client()
        .from("idp_template_items")
        .insert(payload)
        .select()
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as IdpTemplateItemRecord | null;
    },

    async deleteTemplateItem(id: string): Promise<void> {
      const { error } = await client().from("idp_template_items").delete().eq("id", id);
      if (error) throw error;
    },

    async listAssignmentsForTenant(tenantId: string): Promise<IdpAssignmentWithTemplate[]> {
      const { data, error } = await client()
        .from("idp_assignments")
        .select("*, template:idp_templates(*)")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as IdpAssignmentWithTemplate[];
    },

    async listAssignmentsForUser(userId: string): Promise<IdpAssignmentWithTemplate[]> {
      const { data, error } = await client()
        .from("idp_assignments")
        .select("*, template:idp_templates(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as IdpAssignmentWithTemplate[];
    },

    async listAssignmentItems(assignmentId: string): Promise<IdpAssignmentItemRecord[]> {
      const { data, error } = await client()
        .from("idp_assignment_items")
        .select("*")
        .eq("assignment_id", assignmentId);
      if (error) throw error;
      return (data ?? []) as IdpAssignmentItemRecord[];
    },

    async createAssignment(input: AssignIdpInput): Promise<IdpAssignmentRecord | null> {
      const start = input.start_date ?? new Date().toISOString().slice(0, 10);
      const payload = {
        tenant_id: input.tenant_id,
        user_id: input.user_id,
        template_id: input.template_id,
        start_date: start,
        due_date: input.due_date ?? null,
        notes: input.notes ?? null,
      };
      const { data, error } = await client()
        .from("idp_assignments")
        .insert(payload)
        .select()
        .maybeSingle();
      if (error) throw error;
      const created = (data ?? null) as IdpAssignmentRecord | null;
      if (created) await seedItemsForAssignment(created.id, created.template_id, start);
      return created;
    },

    async updateItemStatus(id: string, status: IdpItemStatus): Promise<void> {
      const patch: Record<string, unknown> = { status };
      if (status === "COMPLETED") patch.completed_at = new Date().toISOString();
      const { error } = await client().from("idp_assignment_items").update(patch).eq("id", id);
      if (error) throw error;
    },

    async approveAssignment(id: string, approverId: string): Promise<void> {
      const { error } = await client()
        .from("idp_assignments")
        .update({
          status: "IN_PROGRESS",
          approved_by: approverId,
          approved_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("status", "PENDING_APPROVAL");
      if (error) throw error;
    },

    async rejectAssignment(id: string, approverId: string, reason: string): Promise<void> {
      const { error } = await client()
        .from("idp_assignments")
        .update({
          status: "REJECTED",
          rejected_by: approverId,
          rejected_at: new Date().toISOString(),
          rejection_reason: reason,
        })
        .eq("id", id);
      if (error) throw error;
    },

    async cancelAssignment(id: string): Promise<void> {
      const { error } = await client()
        .from("idp_assignments")
        .update({ status: "CANCELLED" })
        .eq("id", id);
      if (error) throw error;
    },

    async reportByDepartment(tenantId: string) {
      const { data, error } = await client().rpc("idp_report_by_department", {
        p_tenant_id: tenantId,
      });
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => ({
        department_id: (r.department_id as string | null) ?? null,
        department_code: (r.department_code as string | null) ?? null,
        department_name: (r.department_name as string | null) ?? "(Chưa phân khoa)",
        facility_id: (r.facility_id as string | null) ?? null,
        facility_name: (r.facility_name as string | null) ?? null,
        total_assignments: Number(r.total_assignments ?? 0),
        completed: Number(r.completed ?? 0),
        in_progress: Number(r.in_progress ?? 0),
        pending_approval: Number(r.pending_approval ?? 0),
        overdue: Number(r.overdue ?? 0),
        cancelled_or_rejected: Number(r.cancelled_or_rejected ?? 0),
        avg_progress_pct: Number(r.avg_progress_pct ?? 0),
        compliance_pct: Number(r.compliance_pct ?? 0),
      }));
    },

    async reportBySpecialty(tenantId: string) {
      const { data, error } = await client().rpc("idp_report_by_specialty", {
        p_tenant_id: tenantId,
      });
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => ({
        specialty: (r.specialty as string | null) ?? "(Không xác định)",
        total_assignments: Number(r.total_assignments ?? 0),
        completed: Number(r.completed ?? 0),
        in_progress: Number(r.in_progress ?? 0),
        pending_approval: Number(r.pending_approval ?? 0),
        overdue: Number(r.overdue ?? 0),
        cancelled_or_rejected: Number(r.cancelled_or_rejected ?? 0),
        avg_progress_pct: Number(r.avg_progress_pct ?? 0),
        compliance_pct: Number(r.compliance_pct ?? 0),
      }));
    },
  };
}
