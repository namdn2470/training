import type {
  NotificationAdminRow,
  NotificationsAdminRepository,
  NotificationTemplateUpsertInput,
  NotificationTemplateVersionCreateInput,
  NotificationTenantPolicyUpsertInput,
  NotificationTypeUpsertInput,
} from "@/data/contracts/notifications-admin-repository";

interface MockState {
  types: NotificationAdminRow[];
  templates: NotificationAdminRow[];
  versions: Record<string, NotificationAdminRow[]>;
  policies: NotificationAdminRow[];
  deliveries: NotificationAdminRow[];
  notifications: NotificationAdminRow[];
  suppressions: NotificationAdminRow[];
}

export function createMockNotificationsAdminRepository(
  seed?: Partial<MockState>,
): NotificationsAdminRepository {
  const state: MockState = {
    types: seed?.types ?? [],
    templates: seed?.templates ?? [],
    versions: seed?.versions ?? {},
    policies: seed?.policies ?? [],
    deliveries: seed?.deliveries ?? [],
    notifications: seed?.notifications ?? [],
    suppressions: seed?.suppressions ?? [],
  };
  let seq = 0;
  const nextId = () => `mock-${++seq}`;

  return {
    async listDeliveries() {
      return state.deliveries;
    },
    async listNotifications() {
      return state.notifications;
    },
    async listTypes() {
      return state.types;
    },
    async listTypesLite() {
      return state.types.map((t) => ({ id: t.id, code: t.code, name: t.name }));
    },
    async listTemplates() {
      return state.templates;
    },
    async listTemplateVersions(templateId) {
      return state.versions[templateId] ?? [];
    },
    async listPolicies() {
      return state.policies;
    },
    async listSuppressions() {
      return state.suppressions;
    },
    async deleteType(id) {
      state.types = state.types.filter((r) => r.id !== id);
    },
    async upsertType(input: NotificationTypeUpsertInput) {
      const idx = state.types.findIndex((r) => r.id === input.id);
      const row = { ...input, id: input.id || nextId() };
      if (idx >= 0) state.types[idx] = row;
      else state.types.push(row);
    },
    async deleteTemplate(id) {
      state.templates = state.templates.filter((r) => r.id !== id);
    },
    async upsertTemplate(input: NotificationTemplateUpsertInput) {
      const idx = state.templates.findIndex((r) => r.id === input.id);
      const row = { ...input, id: input.id || nextId() };
      if (idx >= 0) state.templates[idx] = row;
      else state.templates.push(row);
    },
    async createTemplateVersion(input: NotificationTemplateVersionCreateInput) {
      const list = state.versions[input.template_id] ?? [];
      const version_number = list.length + 1;
      list.unshift({ ...input, id: nextId(), version_number, is_published: input.publish });
      state.versions[input.template_id] = list;
    },
    async upsertTenantPolicy(input: NotificationTenantPolicyUpsertInput) {
      const idx = state.policies.findIndex((r) => r.tenant_id === input.tenant_id);
      const row = { ...input, id: idx >= 0 ? state.policies[idx].id : nextId() };
      if (idx >= 0) state.policies[idx] = row;
      else state.policies.push(row);
    },
  };
}
