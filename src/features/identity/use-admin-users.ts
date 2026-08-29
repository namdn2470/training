import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getRepositories } from "@/data/repository-provider";

export type UserProfileStatus = "ACTIVE" | "SUSPENDED" | "INACTIVE";

export type AdminUserProfile = {
  id: string;
  auth_user_id: string;
  employee_code: string | null;
  display_name: string;
  full_name: string | null;
  email_normalized: string | null;
  phone: string | null;
  job_title: string | null;
  status: UserProfileStatus;
  row_version: number;
  created_at: string;
  updated_at: string;
  roles: Array<{
    assignment_id: string;
    role_id: string;
    role_code: string;
    role_name: string;
    scope_type: string;
    status: string;
  }>;
};

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: async (): Promise<AdminUserProfile[]> => {
      const repo = getRepositories().identityAdmin;
      const profiles = await repo.listUserProfiles();
      const userIds = profiles.map((p) => p.auth_user_id);
      const assignments = await repo.listAssignmentsForUsers(userIds);
      return profiles.map((p) => ({
        ...p,
        roles: assignments
          .filter((a) => a.user_id === p.auth_user_id)
          .map((a) => ({
            assignment_id: a.id,
            role_id: a.role_id,
            role_code: a.role_code,
            role_name: a.role_name,
            scope_type: a.scope_type,
            status: a.status,
          })),
      }));
    },
    staleTime: 15_000,
  });
}

export function useAdminRoles() {
  return useQuery({
    queryKey: ["admin", "roles"],
    queryFn: async () => {
      return await getRepositories().identityAdmin.listActiveRoles();
    },
    staleTime: 60_000,
  });
}

export function useAdminUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      profile_id: string;
      display_name: string;
      full_name?: string | null;
      job_title?: string | null;
      phone?: string | null;
      expected_version: number;
    }) => {
      return await getRepositories().identityAdmin.updateUserProfile({
        profileId: input.profile_id,
        displayName: input.display_name,
        fullName: input.full_name ?? null,
        jobTitle: input.job_title ?? null,
        phone: input.phone ?? null,
        expectedVersion: input.expected_version,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("Đã cập nhật hồ sơ");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useAdminSetProfileStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      profile_id: string;
      status: UserProfileStatus;
      expected_version: number;
    }) => {
      return await getRepositories().identityAdmin.setUserProfileStatus({
        profileId: input.profile_id,
        status: input.status,
        expectedVersion: input.expected_version,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("Đã cập nhật trạng thái");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useGrantRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      target_user_id: string;
      role_code: string;
      scope_type: "GLOBAL" | "TENANT" | "FACILITY" | "DEPARTMENT";
      tenant_id?: string | null;
      facility_id?: string | null;
      department_id?: string | null;
      grant_reason?: string | null;
    }) => {
      return await getRepositories().identityAdmin.grantRoleAssignment({
        targetUserId: input.target_user_id,
        roleCode: input.role_code,
        scopeType: input.scope_type,
        tenantId: input.tenant_id ?? null,
        facilityId: input.facility_id ?? null,
        departmentId: input.department_id ?? null,
        grantReason: input.grant_reason ?? null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("Đã cấp vai trò");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRevokeRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { assignment_id: string; expected_version?: number }) => {
      const repo = getRepositories().identityAdmin;
      const version =
        input.expected_version ?? (await repo.getAssignmentRowVersion(input.assignment_id));
      await repo.revokeRoleAssignment({
        assignmentId: input.assignment_id,
        expectedVersion: version,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("Đã thu hồi vai trò");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
