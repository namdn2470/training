/**
 * IntegrationOutboxAdminRepository — admin surface for the Integration
 * Outbox monitor UI. Returns raw DB rows for direct table rendering and
 * exposes the trusted `integration_outbox_retry` RPC. Separate from
 * `IntegrationEventRepository` (domain-mapped, entity-level reads) because
 * the admin monitor needs the wire row shape and low-level table filters.
 */
import type { Database } from "@/integrations/supabase/types";

export type OutboxEventRow = Database["public"]["Tables"]["integration_outbox_events"]["Row"];
export type OutboxEventStatus = OutboxEventRow["status"];
export type DeliveryAttemptRow =
  Database["public"]["Tables"]["integration_delivery_attempts"]["Row"];
export type ConsumerInboxRow = Database["public"]["Tables"]["integration_consumer_inbox"]["Row"];
export type OutboxTenantOption = Pick<
  Database["public"]["Tables"]["tenants"]["Row"],
  "id" | "name"
>;

export interface OutboxEventListFilters {
  status?: OutboxEventStatus | null;
  tenantId?: string | null;
  limit?: number;
}

export interface IntegrationOutboxAdminRepository {
  listOutboxEvents(filters: OutboxEventListFilters): Promise<OutboxEventRow[]>;
  retryOutboxEvent(eventId: string): Promise<void>;
  listDeliveryAttempts(limit?: number): Promise<DeliveryAttemptRow[]>;
  listConsumerInbox(limit?: number): Promise<ConsumerInboxRow[]>;
  listTenants(): Promise<OutboxTenantOption[]>;
}
