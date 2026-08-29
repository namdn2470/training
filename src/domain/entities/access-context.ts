import type { EntityId } from "../common/ids";
import type { UserProfileStatus } from "./user-profile";
import type { PermissionScope } from "./role";

export interface AccessScopeGrant {
  scopeType: PermissionScope;
  tenantId: EntityId | null;
  facilityId: EntityId | null;
  departmentId: EntityId | null;
}

/**
 * Sanitized, client-safe view of the caller's authorization state.
 * Must not contain auth tokens, provider metadata, service-role hints,
 * raw SQL rows, or another user's data.
 */
export interface CurrentAccessContext {
  user: {
    id: EntityId;
    authUserId: EntityId;
    displayName: string;
    status: UserProfileStatus;
  };
  roleCodes: readonly string[];
  permissionCodes: readonly string[];
  scopes: readonly AccessScopeGrant[];
}

export const EMPTY_ACCESS_CONTEXT: CurrentAccessContext = Object.freeze({
  user: {
    id: "",
    authUserId: "",
    displayName: "",
    status: "INACTIVE" as UserProfileStatus,
  },
  roleCodes: Object.freeze([]) as readonly string[],
  permissionCodes: Object.freeze([]) as readonly string[],
  scopes: Object.freeze([]) as readonly AccessScopeGrant[],
});
