/**
 * Integration test for AuthProvider covering:
 * - loading state on mount
 * - transition to authenticated when a session exists
 * - transition to unauthenticated when no session
 * - signOut clears the TanStack Query cache
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

type AuthChangeCb = (event: string, session: unknown) => void;
let authChangeCb: AuthChangeCb = () => {};
const state = {
  session: null as null | {
    user: { id: string; email: string; user_metadata: Record<string, unknown> };
  },
};

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: state.session }, error: null })),
      onAuthStateChange: vi.fn((cb: AuthChangeCb) => {
        authChangeCb = cb;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
      signOut: vi.fn(async () => ({ error: null })),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
    },
  },
}));

vi.mock("@/integrations/lovable/index", () => ({
  lovable: { auth: { signInWithOAuth: vi.fn() } },
}));

import { AuthProvider } from "./auth-provider";
import { useAuth } from "./use-auth";

function Wrapper({ children, client }: { children: ReactNode; client: QueryClient }) {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

function Probe() {
  const { status, user } = useAuth();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="user">{user?.email ?? ""}</span>
    </div>
  );
}

beforeEach(() => {
  state.session = null;
  authChangeCb = () => {};
});

describe("AuthProvider", () => {
  it("starts in loading state then unauthenticated with no session", async () => {
    const client = new QueryClient();
    render(
      <Wrapper client={client}>
        <Probe />
      </Wrapper>,
    );
    expect(screen.getByTestId("status").textContent).toBe("loading");
    await waitFor(() => expect(screen.getByTestId("status").textContent).toBe("unauthenticated"));
  });

  it("resolves to authenticated when a session exists", async () => {
    state.session = { user: { id: "u1", email: "a@b.co", user_metadata: { display_name: "A" } } };
    const client = new QueryClient();
    render(
      <Wrapper client={client}>
        <Probe />
      </Wrapper>,
    );
    await waitFor(() => expect(screen.getByTestId("status").textContent).toBe("authenticated"));
    expect(screen.getByTestId("user").textContent).toBe("a@b.co");
  });

  it("SIGNED_OUT event clears TanStack Query cache", async () => {
    state.session = { user: { id: "u1", email: "a@b.co", user_metadata: {} } };
    const client = new QueryClient();
    client.setQueryData(["k"], "cached");
    render(
      <Wrapper client={client}>
        <Probe />
      </Wrapper>,
    );
    await waitFor(() => expect(screen.getByTestId("status").textContent).toBe("authenticated"));
    expect(client.getQueryData(["k"])).toBe("cached");

    act(() => authChangeCb("SIGNED_OUT", null));

    await waitFor(() => expect(screen.getByTestId("status").textContent).toBe("unauthenticated"));
    expect(client.getQueryData(["k"])).toBeUndefined();
  });
});
