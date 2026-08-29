import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getRepositories } from "@/data/repository-provider";
import type {
  AdminDepartmentRow,
  AdminFacilityRow,
  AdminMembershipRow,
  AdminTenantRow,
  AdminUpsertDepartmentInput,
  AdminUpsertFacilityInput,
  AdminUpsertMembershipInput,
  AdminUpsertTenantInput,
} from "@/data/contracts";

export type TenantRow = AdminTenantRow;
export type FacilityRow = AdminFacilityRow;
export type DepartmentRow = AdminDepartmentRow;
export type MembershipRow = AdminMembershipRow;

const repo = () => getRepositories().organizationAdmin;

// ---------- Queries ----------
export function useAdminTenants() {
  return useQuery({
    queryKey: ["admin", "org", "tenants"],
    queryFn: async () => (await repo().listTenants()) as TenantRow[],
  });
}

export function useAdminFacilities(tenantId?: string | null) {
  return useQuery({
    queryKey: ["admin", "org", "facilities", tenantId ?? "all"],
    queryFn: async () => (await repo().listFacilities(tenantId ?? null)) as FacilityRow[],
  });
}

export function useAdminDepartments(tenantId?: string | null, facilityId?: string | null) {
  return useQuery({
    queryKey: ["admin", "org", "departments", tenantId ?? "all", facilityId ?? "all"],
    queryFn: async () =>
      (await repo().listDepartments(tenantId ?? null, facilityId ?? null)) as DepartmentRow[],
    enabled: true,
  });
}

export function useAdminMemberships(params: { tenantId?: string | null; userId?: string | null }) {
  return useQuery({
    queryKey: ["admin", "org", "memberships", params.tenantId ?? "all", params.userId ?? "all"],
    queryFn: async () =>
      (await repo().listMemberships({
        tenantId: params.tenantId ?? null,
        userId: params.userId ?? null,
      })) as MembershipRow[],
  });
}

// ---------- Mutations ----------
function useInvalidate(keys: string[][]) {
  const qc = useQueryClient();
  return () => keys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
}

export function useUpsertTenant() {
  const invalidate = useInvalidate([["admin", "org", "tenants"]]);
  return useMutation({
    mutationFn: async (input: AdminUpsertTenantInput) => repo().upsertTenant(input),
    onSuccess: () => {
      toast.success("Đã lưu tenant");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteTenant() {
  const invalidate = useInvalidate([["admin", "org", "tenants"]]);
  return useMutation({
    mutationFn: async (id: string) => repo().deleteTenant(id),
    onSuccess: () => {
      toast.success("Đã xóa tenant");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpsertFacility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AdminUpsertFacilityInput) => repo().upsertFacility(input),
    onSuccess: () => {
      toast.success("Đã lưu cơ sở");
      qc.invalidateQueries({ queryKey: ["admin", "org", "facilities"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteFacility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => repo().deleteFacility(id),
    onSuccess: () => {
      toast.success("Đã xóa cơ sở");
      qc.invalidateQueries({ queryKey: ["admin", "org", "facilities"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpsertDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AdminUpsertDepartmentInput) => repo().upsertDepartment(input),
    onSuccess: () => {
      toast.success("Đã lưu khoa/phòng");
      qc.invalidateQueries({ queryKey: ["admin", "org", "departments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => repo().deleteDepartment(id),
    onSuccess: () => {
      toast.success("Đã xóa khoa/phòng");
      qc.invalidateQueries({ queryKey: ["admin", "org", "departments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useUpsertMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: AdminUpsertMembershipInput) => repo().upsertMembership(input),
    onSuccess: () => {
      toast.success("Đã lưu phân công");
      qc.invalidateQueries({ queryKey: ["admin", "org", "memberships"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => repo().deleteMembership(id),
    onSuccess: () => {
      toast.success("Đã xóa phân công");
      qc.invalidateQueries({ queryKey: ["admin", "org", "memberships"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
