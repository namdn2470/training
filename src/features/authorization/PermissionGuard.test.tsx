import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PermissionGuard } from "./PermissionGuard";
import { PERMISSIONS } from "./permissions";
import { AuthContext } from "@/features/auth/auth-context";
import type { AuthContextValue } from "@/features/auth/auth-context";

function makeAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: "authenticated",
    user: {
      id: "u1",
      email: "u@x",
      displayName: "U",
      avatarUrl: null,
      roleCodes: [],
      permissionCodes: [PERMISSIONS.DASHBOARD_VIEW],
    },
    error: null,
    signInWithPassword: vi.fn(),
    signUpWithPassword: vi.fn(),
    signInWithGoogle: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updatePassword: vi.fn(),
    signOut: vi.fn(),
    ...overrides,
  } as AuthContextValue;
}

function withAuth(ui: ReactNode, value: AuthContextValue) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // Pre-seed the backend access-context query with a resolved context that
  // mirrors the auth-user permissions so the evaluator picks the backend path.
  if (value.user) {
    qc.setQueryData(["identity-access", "current-context", value.user.id], {
      user: {
        id: value.user.id,
        authUserId: value.user.id,
        displayName: value.user.displayName ?? "",
        status: "ACTIVE" as const,
      },
      roleCodes: value.user.roleCodes ?? [],
      permissionCodes: value.user.permissionCodes ?? [],
      scopes: [],
    });
  }
  return (
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={value}>{ui}</AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe("<PermissionGuard>", () => {
  it("renders children when the permission is granted", () => {
    render(
      withAuth(
        <PermissionGuard permission={PERMISSIONS.DASHBOARD_VIEW}>
          <span>ok</span>
        </PermissionGuard>,
        makeAuth(),
      ),
    );
    expect(screen.getByText("ok")).toBeInTheDocument();
  });

  it("renders fallback when denied", () => {
    render(
      withAuth(
        <PermissionGuard permission={PERMISSIONS.USERS_MANAGE} fallback={<span>no</span>}>
          <span>ok</span>
        </PermissionGuard>,
        makeAuth(),
      ),
    );
    expect(screen.getByText("no")).toBeInTheDocument();
    expect(screen.queryByText("ok")).toBeNull();
  });

  it("fails safe when both permission and anyOf are supplied", () => {
    render(
      withAuth(
        <PermissionGuard
          permission={PERMISSIONS.DASHBOARD_VIEW}
          anyOf={[PERMISSIONS.DASHBOARD_VIEW]}
          fallback={<span>fallback</span>}
        >
          <span>ok</span>
        </PermissionGuard>,
        makeAuth(),
      ),
    );
    expect(screen.getByText("fallback")).toBeInTheDocument();
  });
});
