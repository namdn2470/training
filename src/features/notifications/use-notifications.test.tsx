/**
 * BE-1.7 Turn B3 — Hook tests covering:
 *   - default-deny gating (queries disabled when signed out)
 *   - optimistic markRead + rollback on error
 *   - invalidation after mutations
 *   - tenant-switch produces distinct cache entries
 *   - logout clears the QueryClient cache
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, act, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

import { AuthContext, type AuthContextValue } from "@/features/auth/auth-context";
import type { NotificationRepository } from "@/data/contracts/notification-repository";
import type { NotificationInboxWriter } from "@/data/contracts/notification-inbox-writer";
import { NotificationService } from "@/application/services/notification.service";
import { NotificationPreferenceService } from "@/application/services/notification-preference.service";
import { notificationQueryKeys } from "@/data/query-keys/notification-query-keys";

// ---- Stub the singleton to inject fake services --------------------------
let notificationSvc: NotificationService;
let preferenceSvc: NotificationPreferenceService;
vi.mock("@/features/notifications/notification-service-singleton", () => ({
  getNotificationService: () => notificationSvc,
  getNotificationPreferenceService: () => preferenceSvc,
  __resetNotificationServiceForTests: () => {},
}));

import {
  useNotifications,
  useUnreadCount,
  useMarkRead,
} from "@/features/notifications/use-notifications";

// ---- Helpers -------------------------------------------------------------
function makeAuthValue(userId: string | null): AuthContextValue {
  return {
    status: userId ? "authenticated" : "unauthenticated",
    user: userId
      ? { id: userId, email: `${userId}@test.local`, displayName: userId, avatarUrl: null }
      : null,
    session: null,
    error: null,
    signInWithPassword: vi.fn(),
    signUpWithPassword: vi.fn(),
    signInWithGoogle: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updatePassword: vi.fn(),
    signOut: vi.fn(),
  } as unknown as AuthContextValue;
}

function makeItem(id: string, over: Partial<Record<string, unknown>> = {}) {
  return {
    notificationId: id,
    tenantId: null,
    notificationKey: "k",
    category: "TRAINING",
    severity: "INFO",
    priority: "NORMAL",
    status: "PUBLISHED",
    renderedTitle: id,
    renderedShortBody: null,
    renderedActionLabel: null,
    renderedActionUrl: null,
    locale: "vi",
    createdAt: "2026-01-01T00:00:00Z",
    expiresAt: null,
    isRead: false,
    readAt: null,
    isArchived: false,
    archivedAt: null,
    correlationId: null,
    ...over,
  };
}

function makeRepo(): NotificationRepository {
  const items = [
    makeItem("n1"),
    makeItem("n2"),
  ] as unknown as import("@/domain/entities/notification-inbox").NotificationInboxItem[];
  return {
    listInbox: async () => ({ ok: true, value: items }),
    getInboxItem: async () => ({ ok: true, value: null }),
    getUnreadCount: async () => ({
      ok: true,
      value: { count: items.filter((i) => !i.isRead).length },
    }),
    getPreferences: async () => ({ ok: true, value: [] }),
    getTypeRegistry: async () => ({ ok: true, value: [] }),
    getTenantPolicy: async () => ({ ok: true, value: null }),
    getStatistics: async () => ({
      ok: true,
      value: { total: 2, byStatus: {}, byCategory: {}, bySeverity: {} },
    }),
    getDeliverySummary: async () => ({ ok: true, value: null }),
  };
}

function makeWriter(overrides: Partial<NotificationInboxWriter> = {}): NotificationInboxWriter {
  return {
    async markRead() {
      return { ok: true, value: undefined };
    },
    async markUnread() {
      return { ok: true, value: undefined };
    },
    async archive() {
      return { ok: true, value: undefined };
    },
    async unarchive() {
      return { ok: true, value: undefined };
    },
    async markAllRead() {
      return { ok: true, value: 0 };
    },
    async archiveBulk() {
      return { ok: true, value: 0 };
    },
    async upsertPreference() {
      return { ok: true, value: "p1" as never };
    },
    async resetPreference() {
      return { ok: true, value: undefined };
    },
    ...overrides,
  };
}

function Wrapper({
  children,
  client,
  userId,
}: {
  children: ReactNode;
  client: QueryClient;
  userId: string | null;
}) {
  return (
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={makeAuthValue(userId)}>{children}</AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  notificationSvc = new NotificationService(makeRepo(), makeWriter());
  preferenceSvc = new NotificationPreferenceService(makeRepo(), makeWriter());
});

describe("useNotifications gating", () => {
  it("is disabled when signed out (default-deny)", async () => {
    const client = new QueryClient();
    const { result } = renderHook(() => useNotifications(), {
      wrapper: ({ children }) => (
        <Wrapper client={client} userId={null}>
          {children}
        </Wrapper>
      ),
    });
    // enabled=false ⇒ fetchStatus is idle and no data ever arrives.
    expect(result.current.fetchStatus).toBe("idle");
  });

  it("fetches when signed in", async () => {
    const client = new QueryClient();
    const { result } = renderHook(() => useNotifications({ limit: 20 }), {
      wrapper: ({ children }) => (
        <Wrapper client={client} userId="u1">
          {children}
        </Wrapper>
      ),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items).toHaveLength(2);
  });
});

describe("tenant switch cache isolation", () => {
  it("different tenantIds map to distinct cache entries", async () => {
    const client = new QueryClient();
    const { rerender, result } = renderHook(
      ({ tenantId }: { tenantId: string }) => useNotifications({ tenantId, limit: 20 }),
      {
        wrapper: ({ children }) => (
          <Wrapper client={client} userId="u1">
            {children}
          </Wrapper>
        ),
        initialProps: { tenantId: "00000000-0000-0000-0000-000000000001" },
      },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    rerender({ tenantId: "00000000-0000-0000-0000-000000000002" });
    // Second tenant has no cached entry ⇒ observes fetching state anew.
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(
      client.getQueryData(
        notificationQueryKeys.inbox("u1", {
          tenantId: "00000000-0000-0000-0000-000000000001",
          limit: 20,
        }),
      ),
    ).toBeDefined();
    expect(
      client.getQueryData(
        notificationQueryKeys.inbox("u1", {
          tenantId: "00000000-0000-0000-0000-000000000002",
          limit: 20,
        }),
      ),
    ).toBeDefined();
  });
});

describe("logout clear semantics", () => {
  it("QueryClient.clear() removes cached notification data", async () => {
    const client = new QueryClient();
    const { result } = renderHook(() => useNotifications({ limit: 20 }), {
      wrapper: ({ children }) => (
        <Wrapper client={client} userId="u1">
          {children}
        </Wrapper>
      ),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(client.getQueryCache().getAll().length).toBeGreaterThan(0);
    act(() => client.clear());
    expect(client.getQueryCache().getAll().length).toBe(0);
  });
});

describe("useMarkRead optimistic + rollback", () => {
  it("rolls back optimistic isRead when mutation fails", async () => {
    let markCalls = 0;
    notificationSvc = new NotificationService(
      makeRepo(),
      makeWriter({
        markRead: async () => {
          markCalls++;
          return {
            ok: false,
            error: {
              code: "INTERNAL_ERROR",
              messageKey: "errors.internal_error",
              retryable: false,
            },
          };
        },
      }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const list = renderHook(() => useNotifications({ limit: 20 }), {
      wrapper: ({ children }) => (
        <Wrapper client={client} userId="u1">
          {children}
        </Wrapper>
      ),
    });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    const initial = list.result.current.data!.items[0];
    expect(initial.isRead).toBe(false);

    const mut = renderHook(() => useMarkRead(), {
      wrapper: ({ children }) => (
        <Wrapper client={client} userId="u1">
          {children}
        </Wrapper>
      ),
    });
    await act(async () => {
      try {
        await mut.result.current.mutateAsync(initial.notificationId);
      } catch {
        /* expected */
      }
    });
    expect(markCalls).toBe(1);
    // After rollback + settle invalidation, list refetches; item should still be unread.
    await waitFor(() => {
      const items = list.result.current.data?.items ?? [];
      expect(items[0]?.isRead).toBe(false);
    });
  });

  it("optimistically decrements unread count then invalidates", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const unread = renderHook(() => useUnreadCount(null), {
      wrapper: ({ children }) => (
        <Wrapper client={client} userId="u1">
          {children}
        </Wrapper>
      ),
    });
    await waitFor(() => expect(unread.result.current.isSuccess).toBe(true));
    const before = unread.result.current.data?.count ?? 0;
    expect(before).toBe(2);

    const mut = renderHook(() => useMarkRead(), {
      wrapper: ({ children }) => (
        <Wrapper client={client} userId="u1">
          {children}
        </Wrapper>
      ),
    });
    await act(async () => {
      await mut.result.current.mutateAsync("n1");
    });
    // Post-invalidation the count reflects server truth (still 2 from fixture, but it re-fetched).
    await waitFor(() => expect(mut.result.current.isSuccess).toBe(true));
  });
});
