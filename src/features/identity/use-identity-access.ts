import { useQuery } from "@tanstack/react-query";
import { identityAccessQueryKeys } from "@/data/query-keys";
import { useAuth } from "@/features/auth/use-auth";
import { EMPTY_ACCESS_CONTEXT, type CurrentAccessContext } from "@/domain";
import { getIdentityAccessService } from "./identity-access-service-singleton";
import type { HasPermissionInput } from "@/application/dto/identity-access";

export function useCurrentProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: identityAccessQueryKeys.currentProfile(user?.id ?? null),
    queryFn: async () => {
      const r = await getIdentityAccessService().getCurrentProfile();
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id,
    staleTime: 30_000,
  });
}

export function useCurrentAccessContext() {
  const { user } = useAuth();
  return useQuery<CurrentAccessContext>({
    queryKey: identityAccessQueryKeys.currentContext(user?.id ?? null),
    queryFn: async () => {
      const r = await getIdentityAccessService().getCurrentAccessContext();
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id,
    // Loading / error / unknown user default-deny is enforced downstream
    // by returning EMPTY_ACCESS_CONTEXT — do not surface partial contexts.
    initialData: user?.id ? undefined : EMPTY_ACCESS_CONTEXT,
    staleTime: 30_000,
  });
}

export function useHasPermission(input: HasPermissionInput | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [
      "identity-access",
      "has-permission",
      user?.id ?? "anon",
      input?.permissionCode ?? "",
      input?.scope?.scopeType ?? "",
      input?.scope?.tenantId ?? "",
      input?.scope?.facilityId ?? "",
      input?.scope?.departmentId ?? "",
    ],
    queryFn: async () => {
      if (!input) return false;
      const r = await getIdentityAccessService().hasPermission(input);
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id && !!input,
    staleTime: 30_000,
  });
}

export function useMyRoleAssignments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: identityAccessQueryKeys.myAssignments(user?.id ?? null),
    queryFn: async () => {
      const r = await getIdentityAccessService().listMyRoleAssignments();
      if (!r.ok) throw r.error;
      return r.value;
    },
    enabled: !!user?.id,
    staleTime: 30_000,
  });
}
