import { describe, it, expect } from "vitest";
import { NotificationService } from "./notification.service";
import { NotificationPreferenceService } from "./notification-preference.service";
import type { NotificationRepository } from "@/data/contracts/notification-repository";
import type { NotificationInboxWriter } from "@/data/contracts/notification-inbox-writer";
import type { NotificationInboxItem } from "@/domain/entities/notification-inbox";

function item(id: string, over: Partial<NotificationInboxItem> = {}): NotificationInboxItem {
  return Object.freeze({
    notificationId: id,
    tenantId: null,
    notificationKey: "training.class.approved",
    category: "TRAINING",
    severity: "INFO",
    priority: "NORMAL",
    status: "PUBLISHED",
    renderedTitle: "T",
    renderedShortBody: "B",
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
  }) as NotificationInboxItem;
}

function fakeRepo(items: NotificationInboxItem[]): NotificationRepository {
  return {
    listInbox: async () => ({ ok: true, value: items }),
    getInboxItem: async (id) => ({ ok: true, value: null }),
    getUnreadCount: async () => ({
      ok: true,
      value: { count: items.filter((i) => !i.isRead).length },
    }),
    getPreferences: async () => ({ ok: true, value: [] }),
    getTypeRegistry: async () => ({ ok: true, value: [] }),
    getTenantPolicy: async () => ({ ok: true, value: null }),
    getStatistics: async () => ({
      ok: true,
      value: { total: items.length, byStatus: {}, byCategory: {}, bySeverity: {} },
    }),
    getDeliverySummary: async () => ({ ok: true, value: null }),
  };
}

function fakeWriter(): NotificationInboxWriter & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async markRead(id) {
      calls.push(`markRead:${id}`);
      return { ok: true, value: undefined };
    },
    async markUnread(id) {
      calls.push(`markUnread:${id}`);
      return { ok: true, value: undefined };
    },
    async archive(id) {
      calls.push(`archive:${id}`);
      return { ok: true, value: undefined };
    },
    async unarchive(id) {
      calls.push(`unarchive:${id}`);
      return { ok: true, value: undefined };
    },
    async markAllRead(input) {
      calls.push(`markAllRead:${JSON.stringify(input ?? null)}`);
      return { ok: true, value: 3 };
    },
    async archiveBulk(ids) {
      calls.push(`archiveBulk:${ids.join(",")}`);
      return { ok: true, value: ids.length };
    },
    async upsertPreference(cmd) {
      calls.push(`upsert:${cmd.digestMode}`);
      return { ok: true, value: "pref-1" };
    },
    async resetPreference(id) {
      calls.push(`reset:${id}`);
      return { ok: true, value: undefined };
    },
  };
}

describe("NotificationService", () => {
  it("lists inbox and reports pagination hasMore=true when limit filled", async () => {
    const items = Array.from({ length: 5 }, (_, i) => item(`n-${i}`));
    const svc = new NotificationService(fakeRepo(items), fakeWriter());
    const r = await svc.listInbox({ limit: 5 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.items).toHaveLength(5);
    expect(r.value.limit).toBe(5);
    expect(r.value.hasMore).toBe(true);
  });

  it("hasMore=false when repo returns less than limit", async () => {
    const svc = new NotificationService(fakeRepo([item("a"), item("b")]), fakeWriter());
    const r = await svc.listInbox({ limit: 50 });
    expect(r.ok && r.value.hasMore).toBe(false);
  });

  it("archiveBulk short-circuits empty input", async () => {
    const w = fakeWriter();
    const svc = new NotificationService(fakeRepo([]), w);
    const r = await svc.archiveBulk([]);
    expect(r.ok && r.value).toBe(0);
    expect(w.calls).toHaveLength(0);
  });

  it("archiveBulk deduplicates ids", async () => {
    const w = fakeWriter();
    const svc = new NotificationService(fakeRepo([]), w);
    await svc.archiveBulk(["a", "a", "b"]);
    expect(w.calls[0]).toBe("archiveBulk:a,b");
  });

  it("propagates repo errors as Result.err", async () => {
    const repo: NotificationRepository = {
      ...fakeRepo([]),
      listInbox: async () => ({
        ok: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          messageKey: "errors.service_unavailable",
          retryable: true,
        },
      }),
    };
    const svc = new NotificationService(repo, fakeWriter());
    const r = await svc.listInbox({});
    expect(r.ok).toBe(false);
  });

  it("delegates mark/archive to writer", async () => {
    const w = fakeWriter();
    const svc = new NotificationService(fakeRepo([]), w);
    await svc.markRead("n1");
    await svc.archive("n2");
    await svc.markAllRead({ tenantId: "00000000-0000-0000-0000-000000000001" });
    expect(w.calls).toEqual([
      "markRead:n1",
      "archive:n2",
      `markAllRead:${JSON.stringify({ tenantId: "00000000-0000-0000-0000-000000000001" })}`,
    ]);
  });
});

describe("NotificationPreferenceService", () => {
  it("validates command before delegating to writer", async () => {
    const w = fakeWriter();
    const svc = new NotificationPreferenceService(fakeRepo([]), w);
    let threw = false;
    try {
      await svc.upsert({
        tenantId: null,
        typeKey: null,
        category: null,
        channelInApp: true,
        channelEmail: true,
        channelSms: false,
        channelPush: false,
        digestMode: "invalid" as unknown as "IMMEDIATE",
        quietHoursEnabled: false,
        quietHoursStart: null,
        quietHoursEnd: null,
        quietHoursTimezone: null,
      });
    } catch {
      threw = true;
    }
    expect(threw).toBe(true);
    expect(w.calls).toHaveLength(0);
  });

  it("upsert delegates when validation succeeds", async () => {
    const w = fakeWriter();
    const svc = new NotificationPreferenceService(fakeRepo([]), w);
    const r = await svc.upsert({
      tenantId: null,
      typeKey: null,
      category: null,
      channelInApp: true,
      channelEmail: false,
      channelSms: false,
      channelPush: false,
      digestMode: "IMMEDIATE",
      quietHoursEnabled: false,
      quietHoursStart: null,
      quietHoursEnd: null,
      quietHoursTimezone: null,
    });
    expect(r.ok && r.value).toBe("pref-1");
    expect(w.calls[0]).toBe("upsert:IMMEDIATE");
  });
});
