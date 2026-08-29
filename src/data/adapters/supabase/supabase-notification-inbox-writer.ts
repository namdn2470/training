// ============================================================================
// BE-1.7 Turn B2 — Supabase adapter for the current-user NotificationInboxWriter.
//
// Every RPC below is SECURITY DEFINER, scoped by `resolved_user_id =
// current_application_user_id()` (mark/archive/preferences) or by
// `notification.preference.manage` permission. This adapter deliberately does
// NOT expose publish / cancel / delivery / template-admin methods — those
// live under `src/server/notifications/*` and use the service-role client.
// ============================================================================

import { err, ok, type Result } from "@/application/common";
import { makeError } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type {
  MarkAllReadInput,
  NotificationInboxWriter,
} from "@/data/contracts/notification-inbox-writer";
import {
  validateUpsertPreferenceCommand,
  type UpsertPreferenceCommand,
} from "@/lib/notifications/dto";
import { NotificationValidationError } from "@/domain/entities/notification";
import { supabaseClient } from "@/data/client/supabase-client";
import { mapSupabaseError } from "./map-supabase-error";
import { serializeUpsertPreferenceParams } from "./notification-rpc-params";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = (): any => supabaseClient as any;

function mapThrown(e: unknown) {
  if (e instanceof NotificationValidationError) {
    return makeError("VALIDATION_ERROR", "errors.validation_error", {
      fieldErrors: { [e.field]: e.message },
    });
  }
  return mapSupabaseError(e);
}

function toBigInt(data: unknown): number {
  if (typeof data === "number" && Number.isFinite(data)) return data;
  if (typeof data === "string" && /^-?\d+$/.test(data)) return Number(data);
  return 0;
}

export function createSupabaseNotificationInboxWriter(): NotificationInboxWriter {
  return {
    async markRead(id: EntityId): Promise<Result<void>> {
      try {
        const { error } = await c().rpc("mark_notification_read", { p_notification_id: id });
        if (error) return err(mapSupabaseError(error));
        return ok(undefined);
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async markUnread(id: EntityId): Promise<Result<void>> {
      try {
        const { error } = await c().rpc("mark_notification_unread", { p_notification_id: id });
        if (error) return err(mapSupabaseError(error));
        return ok(undefined);
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async archive(id: EntityId): Promise<Result<void>> {
      try {
        const { error } = await c().rpc("archive_notification", { p_notification_id: id });
        if (error) return err(mapSupabaseError(error));
        return ok(undefined);
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async unarchive(id: EntityId): Promise<Result<void>> {
      try {
        const { error } = await c().rpc("unarchive_notification", { p_notification_id: id });
        if (error) return err(mapSupabaseError(error));
        return ok(undefined);
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async markAllRead(input?: MarkAllReadInput): Promise<Result<number>> {
      try {
        const { data, error } = await c().rpc("mark_all_notifications_read", {
          p_tenant_id: input?.tenantId ?? null,
          p_before: input?.before ?? null,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(toBigInt(data));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async archiveBulk(ids: readonly EntityId[]): Promise<Result<number>> {
      try {
        if (!Array.isArray(ids) || ids.length === 0) return ok(0);
        const { data, error } = await c().rpc("archive_notifications_bulk", {
          p_notification_ids: [...ids],
        });
        if (error) return err(mapSupabaseError(error));
        return ok(toBigInt(data));
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async upsertPreference(cmd: UpsertPreferenceCommand): Promise<Result<EntityId>> {
      try {
        const validated = validateUpsertPreferenceCommand(cmd);
        const params = serializeUpsertPreferenceParams(validated);
        const { data, error } = await c().rpc("upsert_notification_preference", params);
        if (error) return err(mapSupabaseError(error));
        if (typeof data !== "string") {
          return err(makeError("INTERNAL_ERROR"));
        }
        return ok(data as EntityId);
      } catch (e) {
        return err(mapThrown(e));
      }
    },
    async resetPreference(preferenceId: EntityId): Promise<Result<void>> {
      try {
        const { error } = await c().rpc("reset_notification_preference", {
          p_preference_id: preferenceId,
        });
        if (error) return err(mapSupabaseError(error));
        return ok(undefined);
      } catch (e) {
        return err(mapThrown(e));
      }
    },
  };
}
