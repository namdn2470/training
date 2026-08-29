/**
 * BE-1.7 Turn B3 — UI + accessibility render tests.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import "@/lib/i18n";

import { AuthContext, type AuthContextValue } from "@/features/auth/auth-context";
import type { NotificationRepository } from "@/data/contracts/notification-repository";
import type { NotificationInboxWriter } from "@/data/contracts/notification-inbox-writer";
import { NotificationService } from "@/application/services/notification.service";
import { NotificationPreferenceService } from "@/application/services/notification-preference.service";

let notificationSvc: NotificationService;
let preferenceSvc: NotificationPreferenceService;
vi.mock("@/features/notifications/notification-service-singleton", () => ({
  getNotificationService: () => notificationSvc,
  getNotificationPreferenceService: () => preferenceSvc,
  __resetNotificationServiceForTests: () => {},
}));

import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { NotificationEmptyState } from "@/features/notifications/components/NotificationEmptyState";
import { NotificationErrorState } from "@/features/notifications/components/NotificationErrorState";

function auth(userId: string | null): AuthContextValue {
  return {
    status: userId ? "authenticated" : "unauthenticated",
    user: userId ? { id: userId, email: "u@test", displayName: null, avatarUrl: null } : null,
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

function Providers({ children, count }: { children: ReactNode; count: number }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const repo: NotificationRepository = {
    listInbox: async () => ({ ok: true, value: [] }),
    getInboxItem: async () => ({ ok: true, value: null }),
    getUnreadCount: async () => ({ ok: true, value: { count } }),
    getPreferences: async () => ({ ok: true, value: [] }),
    getTypeRegistry: async () => ({ ok: true, value: [] }),
    getTenantPolicy: async () => ({ ok: true, value: null }),
    getStatistics: async () => ({
      ok: true,
      value: { total: 0, byStatus: {}, byCategory: {}, bySeverity: {} },
    }),
    getDeliverySummary: async () => ({ ok: true, value: null }),
  };
  const writer: NotificationInboxWriter = {
    markRead: async () => ({ ok: true, value: undefined }),
    markUnread: async () => ({ ok: true, value: undefined }),
    archive: async () => ({ ok: true, value: undefined }),
    unarchive: async () => ({ ok: true, value: undefined }),
    markAllRead: async () => ({ ok: true, value: 0 }),
    archiveBulk: async () => ({ ok: true, value: 0 }),
    upsertPreference: async () => ({ ok: true, value: "p" as never }),
    resetPreference: async () => ({ ok: true, value: undefined }),
  };
  notificationSvc = new NotificationService(repo, writer);
  preferenceSvc = new NotificationPreferenceService(repo, writer);
  return (
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={auth("u1")}>{children}</AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe("NotificationBell accessibility", () => {
  beforeEach(() => {
    /* new provider per test builds isolated services */
  });

  it("renders as a button with accessible name (empty state)", () => {
    render(
      <Providers count={0}>
        <NotificationBell />
      </Providers>,
    );
    const btn = screen.getByRole("button");
    expect(btn.getAttribute("aria-label")).toBeTruthy();
    expect(btn.getAttribute("aria-haspopup")).toBe("dialog");
    // Meets 44x44 mobile tap target target class.
    expect(btn.className).toContain("min-h-11");
  });

  it("renders unread badge and announces count via aria-label", async () => {
    render(
      <Providers count={5}>
        <NotificationBell />
      </Providers>,
    );
    const btn = await screen.findByRole("button", { name: /5/ });
    expect(btn).toBeDefined();
  });

  it("caps display at 99+", async () => {
    render(
      <Providers count={150}>
        <NotificationBell />
      </Providers>,
    );
    // aria-label carries the exact count; badge shows 99+
    await screen.findByText("99+");
  });
});

describe("Notification empty/error states", () => {
  it("empty state is a status region with description", () => {
    render(<NotificationEmptyState />);
    const status = screen.getByRole("status");
    expect(status).toBeDefined();
    expect(status.textContent).toBeTruthy();
  });

  it("error state is role=alert with retry button when handler provided", () => {
    const onRetry = vi.fn();
    render(<NotificationErrorState onRetry={onRetry} />);
    const alert = screen.getByRole("alert");
    expect(alert).toBeDefined();
    const retry = screen.getByRole("button");
    expect(retry).toBeDefined();
  });
});
