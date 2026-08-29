import { useQuery } from "@tanstack/react-query";
import type {
  ListDepartmentsInput,
  ListFacilitiesInput,
  ListTenantsInput,
} from "@/application/dto/organization";
import { organizationQueryKeys } from "@/data/query-keys";
import { getOrganizationService } from "./organization-service-singleton";

export function useTenants(input?: ListTenantsInput) {
  return useQuery({
    queryKey: organizationQueryKeys.tenants(input),
    queryFn: async () => {
      const r = await getOrganizationService().listTenants(input);
      if (!r.ok) throw r.error;
      return r.value;
    },
    staleTime: 60_000,
  });
}

export function useFacilities(input: ListFacilitiesInput | undefined) {
  return useQuery({
    queryKey: input
      ? organizationQueryKeys.facilities(input)
      : ["organization", "facilities", "idle"],
    queryFn: async () => {
      if (!input) return [];
      const r = await getOrganizationService().listFacilities(input);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!input?.tenantId,
    staleTime: 60_000,
  });
}

export function useDepartments(input: ListDepartmentsInput | undefined) {
  return useQuery({
    queryKey: input
      ? organizationQueryKeys.departments(input)
      : ["organization", "departments", "idle"],
    queryFn: async () => {
      if (!input) return [];
      const r = await getOrganizationService().listDepartments(input);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!input?.tenantId && !!input?.facilityId,
    staleTime: 60_000,
  });
}

export function useOrganizationContext(userId: string | null | undefined) {
  return useQuery({
    queryKey: ["organization", "context", userId ?? "anon"],
    queryFn: async () => {
      if (!userId) throw new Error("no user");
      const r = await getOrganizationService().loadOrganizationContext(userId);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!userId,
    staleTime: 30_000,
  });
}
