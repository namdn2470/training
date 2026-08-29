// ============================================================================
// BE-1.7 Turn B3 — React Query hooks for the notification inbox.
//
// Gating (default-deny):
//   - Every hook is disabled when there is no signed-in user (userId falsy).
//   - Cache is scoped by (userId, tenantId) via notificationQueryKeys so a
//     tenant switch or sign-out flip yields fresh cache keys automatically.
//   - Auth-provider already calls `queryClient.clear()` on SIGNED_OUT
//     (see `src/features/auth/auth-provider.tsx`).
//
// Optimistic updates:
//   - Applied only when a full rollback is available (mutation captures the
//     previous cached snapshot, restores it on error).
//   - `markAllRead` / `archiveBulk` do NOT optimistically rewrite the list
//     (too many keys to touch safely); they invalidate on success.
// ============================================================================

import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import { notificationQueryKeys } from "@/data/query-keys/notification-query-keys";
import {
  getNotificationService,
  getNotificationPreferenceService,
} from "./notification-service-singleton";
import type { EntityId } from "@/domain/common/ids";
import type { NotificationListQuery } from "@/lib/notifications/dto";
import type { UpsertPreferenceCommand } from "@/lib/notifications/dto";
import type {
  NotificationInboxItem,
  NotificationInboxDetail,
  NotificationUnreadCount,
} from "@/domain/entities/notification-inbox";
import type { MarkAllReadInput } from "@/data/contracts/notification-inbox-writer";

// -------- Queries --------

export function useNotifications(query: NotificationListQuery = {}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useQuery({
    queryKey: notificationQueryKeys.inbox(userId, query),
    enabled: !!userId,
    staleTime: 15_000,
    queryFn: async () => {
      const r = await getNotificationService().listInbox(query);
      if (!r.ok) throw r.error;
      return r.value;
    },
  });
}

export function useNotification(id: EntityId | null | undefined) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useQuery({
    queryKey: notificationQueryKeys.detail(userId, id ?? ""),
    enabled: !!userId && !!id,
    staleTime: 30_000,
    queryFn: async () => {
      if (!id) return null;
      const r = await getNotificationService().getInboxItem(id);
      if (!r.ok) throw r.error;
      return r.value;
    },
  });
}

export function useUnreadCount(tenantId?: EntityId | null) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useQuery({
    queryKey: notificationQueryKeys.unreadCount(userId, tenantId ?? null),
    enabled: !!userId,
    staleTime: 10_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const r = await getNotificationService().getUnreadCount(tenantId ?? null);
      if (!r.ok) throw r.error;
      return r.value;
    },
  });
}

export function usePreferences() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useQuery({
    queryKey: notificationQueryKeys.preferences(userId),
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const r = await getNotificationPreferenceService().list();
      if (!r.ok) throw r.error;
      return r.value;
    },
  });
}

export function useStatistics(tenantId?: EntityId | null) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useQuery({
    queryKey: notificationQueryKeys.statistics(userId, tenantId ?? null),
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async () => {
      const r = await getNotificationService().getStatistics(tenantId ?? null);
      if (!r.ok) throw r.error;
      return r.value;
    },
  });
}

export function useRegistry() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useQuery({
    queryKey: notificationQueryKeys.registry(userId),
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const r = await getNotificationService().getTypeRegistry();
      if (!r.ok) throw r.error;
      return r.value;
    },
  });
}

// -------- Mutations --------

interface ItemContext {
  readonly matchedListKeys: readonly QueryKey[];
  readonly listSnapshots: ReadonlyArray<readonly [QueryKey, unknown]>;
  readonly detailKey: QueryKey;
  readonly detailSnapshot: unknown;
  readonly unreadCountKeys: readonly QueryKey[];
  readonly unreadCountSnapshots: ReadonlyArray<readonly [QueryKey, unknown]>;
}

/** Snapshot all matched list caches + detail + unread counts for full rollback. */
function useSnapshotContext() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return async (
    id: EntityId,
    patch: (item: NotificationInboxItem) => NotificationInboxItem,
  ): Promise<ItemContext> => {
    const userKey = notificationQueryKeys.user(userId);
    // Cancel all in-flight notification queries for this user to avoid races.
    await qc.cancelQueries({ queryKey: userKey });

    const listQueries = qc.getQueriesData<{
      items: readonly NotificationInboxItem[];
      limit: number;
      offset: number;
      hasMore: boolean;
    }>({ queryKey: [...userKey] });

    const matchedListKeys: QueryKey[] = [];
    const listSnapshots: Array<readonly [QueryKey, unknown]> = [];
    for (const [key, data] of listQueries) {
      // Only patch inbox list caches, not detail/counts/etc.
      if (!Array.isArray(key) || key[3] !== "t" || key[5] !== "inbox") continue;
      matchedListKeys.push(key);
      listSnapshots.push([key, data]);
      if (data && Array.isArray(data.items)) {
        qc.setQueryData(key, {
          ...data,
          items: data.items.map((it) => (it.notificationId === id ? patch(it) : it)),
        });
      }
    }

    const detailKey = notificationQueryKeys.detail(userId, id);
    const detailSnapshot = qc.getQueryData<NotificationInboxDetail | null>(detailKey);
    if (detailSnapshot) {
      const patched = patch({
        // detail is a superset of inbox item — treat as inbox item for the mapper
        ...(detailSnapshot as unknown as NotificationInboxItem),
      });
      qc.setQueryData(detailKey, { ...(detailSnapshot as object), ...patched });
    }

    // Snapshot all unread-count caches for this user (any tenant scope).
    const unreadQueries = qc.getQueriesData<NotificationUnreadCount>({ queryKey: [...userKey] });
    const unreadCountKeys: QueryKey[] = [];
    const unreadCountSnapshots: Array<readonly [QueryKey, unknown]> = [];
    for (const [key, data] of unreadQueries) {
      if (!Array.isArray(key) || key[5] !== "unread-count") continue;
      unreadCountKeys.push(key);
      unreadCountSnapshots.push([key, data]);
    }

    return {
      matchedListKeys,
      listSnapshots,
      detailKey,
      detailSnapshot,
      unreadCountKeys,
      unreadCountSnapshots,
    };
  };
}

function useRollback() {
  const qc = useQueryClient();
  return (ctx: ItemContext | undefined) => {
    if (!ctx) return;
    for (const [key, data] of ctx.listSnapshots) qc.setQueryData(key, data);
    qc.setQueryData(ctx.detailKey, ctx.detailSnapshot);
    for (const [key, data] of ctx.unreadCountSnapshots) qc.setQueryData(key, data);
  };
}

function useInvalidateAllForUser() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return () => qc.invalidateQueries({ queryKey: notificationQueryKeys.user(userId) });
}

export function useMarkRead() {
  const snapshot = useSnapshotContext();
  const rollback = useRollback();
  const invalidateAll = useInvalidateAllForUser();
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return useMutation<void, unknown, EntityId, ItemContext>({
    mutationFn: async (id) => {
      const r = await getNotificationService().markRead(id);
      if (!r.ok) throw r.error;
    },
    onMutate: async (id) => {
      const nowIso = new Date().toISOString();
      const ctx = await snapshot(id, (it) => ({
        ...it,
        isRead: true,
        readAt: it.readAt ?? nowIso,
      }));
      // Optimistically decrement unread counts.
      for (const key of ctx.unreadCountKeys) {
        qc.setQueryData<NotificationUnreadCount>(key, (prev) =>
          prev ? { count: Math.max(0, prev.count - 1) } : prev,
        );
      }
      return ctx;
    },
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: () => {
      // Reconcile with server truth.
      qc.invalidateQueries({ queryKey: notificationQueryKeys.user(userId) });
      void invalidateAll;
    },
  });
}

export function useMarkUnread() {
  const snapshot = useSnapshotContext();
  const rollback = useRollback();
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return useMutation<void, unknown, EntityId, ItemContext>({
    mutationFn: async (id) => {
      const r = await getNotificationService().markUnread(id);
      if (!r.ok) throw r.error;
    },
    onMutate: async (id) => {
      const ctx = await snapshot(id, (it) => ({ ...it, isRead: false, readAt: null }));
      for (const key of ctx.unreadCountKeys) {
        qc.setQueryData<NotificationUnreadCount>(key, (prev) =>
          prev ? { count: prev.count + 1 } : prev,
        );
      }
      return ctx;
    },
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: () => qc.invalidateQueries({ queryKey: notificationQueryKeys.user(userId) }),
  });
}

export function useArchive() {
  const snapshot = useSnapshotContext();
  const rollback = useRollback();
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return useMutation<void, unknown, EntityId, ItemContext>({
    mutationFn: async (id) => {
      const r = await getNotificationService().archive(id);
      if (!r.ok) throw r.error;
    },
    onMutate: async (id) => {
      const nowIso = new Date().toISOString();
      return snapshot(id, (it) => ({
        ...it,
        isArchived: true,
        archivedAt: it.archivedAt ?? nowIso,
      }));
    },
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: () => qc.invalidateQueries({ queryKey: notificationQueryKeys.user(userId) }),
  });
}

export function useUnarchive() {
  const snapshot = useSnapshotContext();
  const rollback = useRollback();
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  return useMutation<void, unknown, EntityId, ItemContext>({
    mutationFn: async (id) => {
      const r = await getNotificationService().unarchive(id);
      if (!r.ok) throw r.error;
    },
    onMutate: async (id) => snapshot(id, (it) => ({ ...it, isArchived: false, archivedAt: null })),
    onError: (_e, _v, ctx) => rollback(ctx),
    onSettled: () => qc.invalidateQueries({ queryKey: notificationQueryKeys.user(userId) }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useMutation<number, unknown, MarkAllReadInput | undefined>({
    mutationFn: async (input) => {
      const r = await getNotificationService().markAllRead(input);
      if (!r.ok) throw r.error;
      return r.value;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationQueryKeys.user(userId) }),
  });
}

export function useArchiveBulk() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useMutation<number, unknown, readonly EntityId[]>({
    mutationFn: async (ids) => {
      const r = await getNotificationService().archiveBulk(ids);
      if (!r.ok) throw r.error;
      return r.value;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationQueryKeys.user(userId) }),
  });
}

export function useUpdatePreference() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useMutation<EntityId, unknown, UpsertPreferenceCommand>({
    mutationFn: async (cmd) => {
      const r = await getNotificationPreferenceService().upsert(cmd);
      if (!r.ok) throw r.error;
      return r.value;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationQueryKeys.preferences(userId) }),
  });
}

export function useResetPreference() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  return useMutation<void, unknown, EntityId>({
    mutationFn: async (preferenceId) => {
      const r = await getNotificationPreferenceService().reset(preferenceId);
      if (!r.ok) throw r.error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationQueryKeys.preferences(userId) }),
  });
}
