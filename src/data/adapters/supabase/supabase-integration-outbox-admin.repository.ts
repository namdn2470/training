import { supabaseClient } from "@/data/client/supabase-client";
import type {
  ConsumerInboxRow,
  DeliveryAttemptRow,
  IntegrationOutboxAdminRepository,
  OutboxEventListFilters,
  OutboxEventRow,
  OutboxTenantOption,
} from "@/data/contracts/integration-outbox-admin-repository";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- adapter-only untyped access to raw Data API
const c = (): any => supabaseClient as any;

export function createSupabaseIntegrationOutboxAdminRepository(): IntegrationOutboxAdminRepository {
  return {
    async listOutboxEvents(filters: OutboxEventListFilters): Promise<OutboxEventRow[]> {
      let q = c()
        .from("integration_outbox_events")
        .select("*")
        .order("occurred_at", { ascending: false })
        .limit(filters.limit ?? 500);
      if (filters.status) q = q.eq("status", filters.status);
      if (filters.tenantId) q = q.eq("tenant_id", filters.tenantId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as OutboxEventRow[];
    },

    async retryOutboxEvent(eventId: string): Promise<void> {
      const { error } = await c().rpc("integration_outbox_retry", { p_event_id: eventId });
      if (error) throw error;
    },

    async listDeliveryAttempts(limit = 500): Promise<DeliveryAttemptRow[]> {
      const { data, error } = await c()
        .from("integration_delivery_attempts")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as DeliveryAttemptRow[];
    },

    async listConsumerInbox(limit = 500): Promise<ConsumerInboxRow[]> {
      const { data, error } = await c()
        .from("integration_consumer_inbox")
        .select("*")
        .order("processed_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as ConsumerInboxRow[];
    },

    async listTenants(): Promise<OutboxTenantOption[]> {
      const { data, error } = await c().from("tenants").select("id,name").order("name");
      if (error) throw error;
      return (data ?? []) as OutboxTenantOption[];
    },
  };
}
