import {
  derivePermissionsFromRoles,
  isPermissionCode,
  isRoleCode,
  type PermissionCode,
  type RoleCode,
} from "@/features/authorization";
import { findMockUserByEmail } from "./mock-users";

export interface MockAuthorization {
  roleCodes: RoleCode[];
  permissionCodes: PermissionCode[];
}

type EnvRecord = Record<string, unknown>;

function getEnv(): EnvRecord {
  try {
    return (import.meta as unknown as { env?: EnvRecord }).env ?? {};
  } catch {
    return {};
  }
}

/**
 * Detects a production build. Mock authorization is fail-closed in production
 * regardless of any explicit opt-in via `VITE_USE_MOCK_AUTHORIZATION`.
 */
export function isProductionEnvironment(env: EnvRecord = getEnv()): boolean {
  const mode = env.MODE ?? env.NODE_ENV;
  if (typeof mode === "string" && mode.toLowerCase() === "production") return true;
  if (env.PROD === true || env.PROD === "true") return true;
  return false;
}

/**
 * Mock authorization is enabled outside of production unless
 * `VITE_USE_MOCK_AUTHORIZATION` is explicitly set to a falsy value.
 * In production it is always disabled (fail closed).
 */
export function isMockAuthorizationEnabled(env: EnvRecord = getEnv()): boolean {
  if (isProductionEnvironment(env)) return false;
  const raw = env.VITE_USE_MOCK_AUTHORIZATION;
  if (raw === undefined || raw === null || raw === "") return true;
  if (typeof raw === "string") {
    const v = raw.trim().toLowerCase();
    return !(v === "false" || v === "0" || v === "off" || v === "no");
  }
  return raw !== false;
}

function resolveDefaultRole(env: EnvRecord): RoleCode | null {
  const raw = env.VITE_MOCK_DEFAULT_ROLE;
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (value === "") return null;
  return isRoleCode(value) ? value : null;
}

const EMPTY_AUTHZ: MockAuthorization = { roleCodes: [], permissionCodes: [] };

/**
 * Resolve a mock authorization payload for a Supabase user's email.
 *
 * Security model (Stage D.1):
 * - Fail closed in production (`isProductionEnvironment` → returns `null`).
 * - Return `null` when mock authorization is disabled via env.
 * - Known demo accounts → their declared roles + derived permissions.
 * - Unknown emails → **default deny** (empty roleCodes/permissionCodes),
 *   unless a `VITE_MOCK_DEFAULT_ROLE` is set to a valid RoleCode, in which
 *   case that role's permissions are granted (developer opt-in only).
 *
 * The previous fallback to `SYSTEM_ADMIN` for unknown emails was a privilege
 * escalation bug and has been removed.
 */
export function resolveMockAuthorization(
  email: string | null | undefined,
  opts: { enabled?: boolean; env?: EnvRecord } = {},
): MockAuthorization | null {
  const env = opts.env ?? getEnv();
  const enabled = opts.enabled ?? isMockAuthorizationEnabled(env);
  if (!enabled) return null;

  const record = findMockUserByEmail(email);
  if (record) {
    const roleCodes = (record.roleCodes as unknown[]).filter(isRoleCode) as RoleCode[];
    const permissionCodes = derivePermissionsFromRoles(roleCodes).filter(
      isPermissionCode,
    ) as PermissionCode[];
    return { roleCodes, permissionCodes };
  }

  const defaultRole = resolveDefaultRole(env);
  if (defaultRole) {
    const roleCodes: RoleCode[] = [defaultRole];
    const permissionCodes = derivePermissionsFromRoles(roleCodes).filter(
      isPermissionCode,
    ) as PermissionCode[];
    return { roleCodes, permissionCodes };
  }

  // Default deny — unknown users get no roles and no permissions.
  return { ...EMPTY_AUTHZ };
}
