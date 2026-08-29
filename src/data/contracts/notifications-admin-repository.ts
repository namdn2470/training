// Admin-side repository for notification catalog & policy CRUD.
// Distinct from NotificationRepository (user inbox reads).
// Row shape stays dynamic to match the generic admin DataGrid.

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin panel reads dynamic row shapes across 7 notification tables; a shared indexable alias is required (matches the AnyRow decision in NotificationsAdminTab).
export type NotificationAdminRow = Record<string, any>;

export interface NotificationTypeUpsertInput {
  id: string;
  notification_key: string;
  notification_name: string;
  category: string;
  description: string;
  default_severity: "CRITICAL" | "HIGH" | "INFO" | "SUCCESS" | "WARNING";
  default_priority: "HIGH" | "LOW" | "NORMAL" | "URGENT";
  default_channels: ("EMAIL" | "IN_APP" | "PUSH" | "SMS" | "VOICE" | "WEBHOOK")[];
  is_active: boolean;
  allows_user_opt_out: boolean;
  supports_digest: boolean;
}

export interface NotificationTemplateUpsertInput {
  id: string;
  tenant_id: string;
  notification_type_id: string;
  template_key: string;
  channel: "EMAIL" | "IN_APP" | "PUSH" | "SMS" | "VOICE" | "WEBHOOK";
  default_locale: string;
  is_active: boolean;
}

export interface NotificationTemplateVersionCreateInput {
  template_id: string;
  locale: string;
  subject: string;
  title: string;
  body: string;
  short_body: string;
  action_label: string;
  action_url: string;
  variable_schema: unknown;
  content_classification: "INTERNAL" | "PUBLIC" | "RESTRICTED" | "SENSITIVE";
  publish: boolean;
}

export interface NotificationTenantPolicyUpsertInput {
  tenant_id: string;
  default_in_app: boolean;
  default_email: boolean;
  default_sms: boolean;
  default_push: boolean;
  allow_email: boolean;
  allow_sms: boolean;
  allow_push: boolean;
  default_locale: string;
  default_timezone: string;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  urgent_bypass: boolean;
  critical_bypass: boolean;
  max_per_user_per_hour: number;
  max_external_per_user_per_hour: number;
  digest_enabled: boolean;
}

export interface NotificationsAdminRepository {
  listDeliveries(limit?: number): Promise<readonly NotificationAdminRow[]>;
  listNotifications(limit?: number): Promise<readonly NotificationAdminRow[]>;
  listTypes(): Promise<readonly NotificationAdminRow[]>;
  listTypesLite(): Promise<readonly NotificationAdminRow[]>;
  listTemplates(limit?: number): Promise<readonly NotificationAdminRow[]>;
  listTemplateVersions(
    templateId: string,
    limit?: number,
  ): Promise<readonly NotificationAdminRow[]>;
  listPolicies(): Promise<readonly NotificationAdminRow[]>;
  listSuppressions(): Promise<readonly NotificationAdminRow[]>;

  deleteType(id: string): Promise<void>;
  upsertType(input: NotificationTypeUpsertInput): Promise<void>;
  deleteTemplate(id: string): Promise<void>;
  upsertTemplate(input: NotificationTemplateUpsertInput): Promise<void>;
  createTemplateVersion(input: NotificationTemplateVersionCreateInput): Promise<void>;
  upsertTenantPolicy(input: NotificationTenantPolicyUpsertInput): Promise<void>;
}
