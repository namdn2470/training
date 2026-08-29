// ============================================================================
// BE-1.7 Turn B2 — Mock NotificationInboxWriter for tests / dev only.
// ============================================================================

import { ok, type Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type {
  MarkAllReadInput,
  NotificationInboxWriter,
} from "@/data/contracts/notification-inbox-writer";
import {
  validateUpsertPreferenceCommand,
  type UpsertPreferenceCommand,
} from "@/lib/notifications/dto";

export interface MockInboxWriterCall {
  readonly op: string;
  readonly args: Readonly<Record<string, unknown>>;
}

export interface MockInboxWriter extends NotificationInboxWriter {
  readonly calls: readonly MockInboxWriterCall[];
}

export function createMockNotificationInboxWriter(): MockInboxWriter {
  const calls: MockInboxWriterCall[] = [];
  const record = (op: string, args: Record<string, unknown>) => {
    calls.push(Object.freeze({ op, args: Object.freeze({ ...args }) }));
  };
  return {
    get calls() {
      return calls;
    },
    async markRead(id: EntityId): Promise<Result<void>> {
      record("markRead", { id });
      return ok(undefined);
    },
    async markUnread(id: EntityId): Promise<Result<void>> {
      record("markUnread", { id });
      return ok(undefined);
    },
    async archive(id: EntityId): Promise<Result<void>> {
      record("archive", { id });
      return ok(undefined);
    },
    async unarchive(id: EntityId): Promise<Result<void>> {
      record("unarchive", { id });
      return ok(undefined);
    },
    async markAllRead(input?: MarkAllReadInput): Promise<Result<number>> {
      record("markAllRead", { input: input ?? null });
      return ok(0);
    },
    async archiveBulk(ids: readonly EntityId[]): Promise<Result<number>> {
      record("archiveBulk", { ids: [...ids] });
      return ok(ids.length);
    },
    async upsertPreference(cmd: UpsertPreferenceCommand): Promise<Result<EntityId>> {
      const validated = validateUpsertPreferenceCommand(cmd);
      record("upsertPreference", { cmd: validated });
      return ok("00000000-0000-0000-0000-000000000001" as EntityId);
    },
    async resetPreference(preferenceId: EntityId): Promise<Result<void>> {
      record("resetPreference", { preferenceId });
      return ok(undefined);
    },
  };
}
