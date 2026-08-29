import { describe, it, expect } from "vitest";
import { notificationQueryKeys } from "./notification-query-keys";

describe("notificationQueryKeys", () => {
  it("is user-scoped: keys differ across user ids", () => {
    const a = notificationQueryKeys.inbox("u1");
    const b = notificationQueryKeys.inbox("u2");
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
  });

  it("is tenant-scoped: same user + different tenants ⇒ different keys", () => {
    const a = notificationQueryKeys.inbox("u1", {
      tenantId: "00000000-0000-0000-0000-000000000001",
    });
    const b = notificationQueryKeys.inbox("u1", {
      tenantId: "00000000-0000-0000-0000-000000000002",
    });
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
  });

  it("is deterministic: equivalent filter permutations collapse to identical keys", () => {
    const a = notificationQueryKeys.inbox("u1", {
      tenantId: "00000000-0000-0000-0000-000000000001",
      unreadOnly: true,
      limit: 20,
    });
    const b = notificationQueryKeys.inbox("u1", {
      limit: 20,
      unreadOnly: true,
      tenantId: "00000000-0000-0000-0000-000000000001",
    });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("is collision-free across categories (inbox vs statistics vs registry)", () => {
    const inbox = JSON.stringify(notificationQueryKeys.inbox("u1"));
    const stats = JSON.stringify(notificationQueryKeys.statistics("u1", null));
    const reg = JSON.stringify(notificationQueryKeys.registry("u1"));
    const prefs = JSON.stringify(notificationQueryKeys.preferences("u1"));
    const set = new Set([inbox, stats, reg, prefs]);
    expect(set.size).toBe(4);
  });

  it("anonymizes null user id", () => {
    const key = notificationQueryKeys.inbox(null) as readonly unknown[];
    expect(key).toContain("anon");
  });

  it("all-key prefixes every scoped key", () => {
    const all = notificationQueryKeys.all;
    const inbox = notificationQueryKeys.inbox("u1", {
      tenantId: "00000000-0000-0000-0000-000000000001",
    }) as readonly unknown[];
    expect(inbox[0]).toBe(all[0]);
  });

  it("user() prefixes all user-scoped keys (invalidation base)", () => {
    const userKey = notificationQueryKeys.user("u1") as readonly unknown[];
    const inbox = notificationQueryKeys.inbox("u1", {
      tenantId: "00000000-0000-0000-0000-000000000001",
    }) as readonly unknown[];
    const detail = notificationQueryKeys.detail("u1", "n1") as readonly unknown[];
    const unread = notificationQueryKeys.unreadCount(
      "u1",
      "00000000-0000-0000-0000-000000000001",
    ) as readonly unknown[];
    for (let i = 0; i < userKey.length; i++) {
      expect(inbox[i]).toBe(userKey[i]);
      expect(detail[i]).toBe(userKey[i]);
      expect(unread[i]).toBe(userKey[i]);
    }
  });
});
