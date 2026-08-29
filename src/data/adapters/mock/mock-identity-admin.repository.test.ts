import { describe, it, expect } from "vitest";
import { createMockIdentityAdminRepository } from "./mock-identity-admin.repository";

describe("mock identity admin repository", () => {
  it("records updateUserProfile params exactly", async () => {
    const repo = createMockIdentityAdminRepository();
    await repo.updateUserProfile({
      profileId: "p1",
      displayName: "Nguyen A",
      fullName: null,
      jobTitle: null,
      phone: null,
      expectedVersion: 3,
    });
    expect(repo.calls.updateUserProfile).toHaveLength(1);
    expect(repo.calls.updateUserProfile[0].expectedVersion).toBe(3);
  });

  it("records grantRoleAssignment with all scope fields", async () => {
    const repo = createMockIdentityAdminRepository();
    await repo.grantRoleAssignment({
      targetUserId: "u1",
      roleCode: "TENANT_ADMIN",
      scopeType: "TENANT",
      tenantId: "t1",
      facilityId: null,
      departmentId: null,
      grantReason: "onboarding",
    });
    expect(repo.calls.grantRoleAssignment[0].roleCode).toBe("TENANT_ADMIN");
    expect(repo.calls.grantRoleAssignment[0].scopeType).toBe("TENANT");
  });

  it("propagates the configured error (preserves permission-denied UX)", async () => {
    const err = new Error("permission denied for role_admin");
    const repo = createMockIdentityAdminRepository({ throwError: err });
    await expect(
      repo.revokeRoleAssignment({ assignmentId: "a1", expectedVersion: 1 }),
    ).rejects.toThrow("permission denied for role_admin");
  });
});
