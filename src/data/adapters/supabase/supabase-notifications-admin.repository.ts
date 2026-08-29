import { supabaseClient } from "@/data/client/supabase-client";
import type {
  NotificationAdminRow,
  NotificationsAdminRepository,
  NotificationTemplateUpsertInput,
  NotificationTemplateVersionCreateInput,
  NotificationTenantPolicyUpsertInput,
  NotificationTypeUpsertInput,
} from "@/data/contracts/notifications-admin-repository";
import type { Json } from "@/integrations/supabase/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin panel reads dynamic row shapes across 7 notification tables; a shared indexable alias is required (mirrors AnyRow in NotificationsAdminTab).
type AnyRow = Record<string, any>;

async function listTable(
  table: string,
  opts: { order?: string; ascending?: boolean; limit?: number; select?: string } = {},
): Promise<readonly NotificationAdminRow[]> {
  const q = supabaseClient
    .from(table as never)
    .select(opts.select ?? "*")
    .limit(opts.limit ?? 200);
  if (opts.order) q.order(opts.order, { ascending: opts.ascending ?? false });
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data as AnyRow[]) ?? [];
}

export function createSupabaseNotificationsAdminRepository(): NotificationsAdminRepository {
  return {
    listDeliveries(limit = 1000) {
      return listTable("notification_deliveries", { order: "created_at", limit });
    },
    listNotifications(limit = 1000) {
      return listTable("notifications", { order: "created_at", limit });
    },
    listTypes() {
      return listTable("notification_types", { order: "notification_key", ascending: true });
    },
    listTypesLite() {
      return listTable("notification_types", {
        order: "code",
        ascending: true,
        select: "id, code, name",
      });
    },
    listTemplates(limit = 500) {
      return listTable("notification_templates", {
        order: "template_key",
        ascending: true,
        limit,
      });
    },
    async listTemplateVersions(templateId, limit = 200) {
      const { data, error } = await supabaseClient
        .from("notification_template_versions")
        .select("*")
        .eq("notification_template_id", templateId)
        .order("version_number", { ascending: false })
        .limit(limit);
      if (error) throw new Error(error.message);
      return (data as AnyRow[]) ?? [];
    },
    listPolicies() {
      return listTable("notification_tenant_policies", { order: "created_at" });
    },
    listSuppressions() {
      return listTable("notification_suppressions", { order: "created_at" });
    },

    async deleteType(id) {
      const { error } = await supabaseClient.rpc("notification_type_delete", { p_id: id });
      if (error) throw new Error(error.message);
    },
    async upsertType(input: NotificationTypeUpsertInput) {
      const { error } = await supabaseClient.rpc("notification_type_upsert", {
        p_id: input.id,
        p_notification_key: input.notification_key,
        p_notification_name: input.notification_name,
        p_category: input.category,
        p_description: input.description,
        p_default_severity: input.default_severity,
        p_default_priority: input.default_priority,
        p_default_channels: input.default_channels,
        p_is_active: input.is_active,
        p_allows_user_opt_out: input.allows_user_opt_out,
        p_supports_digest: input.supports_digest,
      });
      if (error) throw new Error(error.message);
    },
    async deleteTemplate(id) {
      const { error } = await supabaseClient.rpc("notification_template_delete", { p_id: id });
      if (error) throw new Error(error.message);
    },
    async upsertTemplate(input: NotificationTemplateUpsertInput) {
      const { error } = await supabaseClient.rpc("notification_template_upsert", {
        p_id: input.id,
        p_tenant_id: input.tenant_id,
        p_notification_type_id: input.notification_type_id,
        p_template_key: input.template_key,
        p_channel: input.channel,
        p_default_locale: input.default_locale,
        p_is_active: input.is_active,
      });
      if (error) throw new Error(error.message);
    },
    async createTemplateVersion(input: NotificationTemplateVersionCreateInput) {
      const { error } = await supabaseClient.rpc("notification_template_version_create", {
        p_template_id: input.template_id,
        p_locale: input.locale,
        p_subject: input.subject,
        p_title: input.title,
        p_body: input.body,
        p_short_body: input.short_body,
        p_action_label: input.action_label,
        p_action_url: input.action_url,
        p_variable_schema: input.variable_schema as Json,
        p_content_classification: input.content_classification,
        p_publish: input.publish,
      });
      if (error) throw new Error(error.message);
    },
    async upsertTenantPolicy(input: NotificationTenantPolicyUpsertInput) {
      const { error } = await supabaseClient.rpc("notification_tenant_policy_upsert", {
        p_tenant_id: input.tenant_id,
        p_default_in_app: input.default_in_app,
        p_default_email: input.default_email,
        p_default_sms: input.default_sms,
        p_default_push: input.default_push,
        p_allow_email: input.allow_email,
        p_allow_sms: input.allow_sms,
        p_allow_push: input.allow_push,
        p_default_locale: input.default_locale,
        p_default_timezone: input.default_timezone,
        p_quiet_hours_enabled: input.quiet_hours_enabled,
        p_quiet_hours_start: input.quiet_hours_start,
        p_quiet_hours_end: input.quiet_hours_end,
        p_urgent_bypass: input.urgent_bypass,
        p_critical_bypass: input.critical_bypass,
        p_max_per_user_per_hour: input.max_per_user_per_hour,
        p_max_external_per_user_per_hour: input.max_external_per_user_per_hour,
        p_digest_enabled: input.digest_enabled,
      });
      if (error) throw new Error(error.message);
    },
  };
}
