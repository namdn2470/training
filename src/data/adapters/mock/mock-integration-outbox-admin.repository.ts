import type {
  ConsumerInboxRow,
  DeliveryAttemptRow,
  IntegrationOutboxAdminRepository,
  OutboxEventListFilters,
  OutboxEventRow,
  OutboxTenantOption,
} from "@/data/contracts/integration-outbox-admin-repository";

export function createMockIntegrationOutboxAdminRepository(): IntegrationOutboxAdminRepository {
  const events: OutboxEventRow[] = [];
  const attempts: DeliveryAttemptRow[] = [];
  const inbox: ConsumerInboxRow[] = [];
  const tenants: OutboxTenantOption[] = [];
  return {
    async listOutboxEvents(filters: OutboxEventListFilters) {
      let out = events.slice();
      if (filters.status) out = out.filter((e) => e.status === filters.status);
      if (filters.tenantId) out = out.filter((e) => e.tenant_id === filters.tenantId);
      return out.slice(0, filters.limit ?? 500);
    },
    async retryOutboxEvent(_eventId: string) {
      /* no-op for mock */
    },
    async listDeliveryAttempts(limit = 500) {
      return attempts.slice(0, limit);
    },
    async listConsumerInbox(limit = 500) {
      return inbox.slice(0, limit);
    },
    async listTenants() {
      return tenants.slice();
    },
  };
}
