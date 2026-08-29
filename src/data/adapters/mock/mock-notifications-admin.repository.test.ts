import { describe, expect, it } from "vitest";
import { createMockNotificationsAdminRepository } from "./mock-notifications-admin.repository";

describe("MockNotificationsAdminRepository", () => {
  it("upsert + delete types round-trip", async () => {
    const repo = createMockNotificationsAdminRepository();
    await repo.upsertType({
      id: "t1",
      notification_key: "k",
      notification_name: "n",
      category: "c",
      description: "",
      default_severity: "INFO",
      default_priority: "NORMAL",
      default_channels: ["IN_APP"],
      is_active: true,
      allows_user_opt_out: true,
      supports_digest: false,
    });
    expect(await repo.listTypes()).toHaveLength(1);
    await repo.deleteType("t1");
    expect(await repo.listTypes()).toHaveLength(0);
  });

  it("createTemplateVersion increments version_number", async () => {
    const repo = createMockNotificationsAdminRepository();
    const base = {
      template_id: "tpl-1",
      locale: "vi",
      subject: "",
      title: "T",
      body: "B",
      short_body: "",
      action_label: "",
      action_url: "",
      variable_schema: {},
      content_classification: "INTERNAL" as const,
      publish: false,
    };
    await repo.createTemplateVersion(base);
    await repo.createTemplateVersion({ ...base, publish: true });
    const vs = await repo.listTemplateVersions("tpl-1");
    expect(vs).toHaveLength(2);
    expect(vs[0].version_number).toBe(2);
    expect(vs[0].is_published).toBe(true);
  });

  it("upsertTenantPolicy overwrites by tenant_id", async () => {
    const repo = createMockNotificationsAdminRepository();
    const base = {
      tenant_id: "tenant-1",
      default_in_app: true,
      default_email: true,
      default_sms: false,
      default_push: false,
      allow_email: true,
      allow_sms: false,
      allow_push: false,
      default_locale: "vi",
      default_timezone: "Asia/Ho_Chi_Minh",
      quiet_hours_enabled: false,
      quiet_hours_start: "22:00",
      quiet_hours_end: "07:00",
      urgent_bypass: true,
      critical_bypass: true,
      max_per_user_per_hour: 50,
      max_external_per_user_per_hour: 20,
      digest_enabled: false,
    };
    await repo.upsertTenantPolicy(base);
    await repo.upsertTenantPolicy({ ...base, digest_enabled: true });
    const policies = await repo.listPolicies();
    expect(policies).toHaveLength(1);
    expect(policies[0].digest_enabled).toBe(true);
  });
});
