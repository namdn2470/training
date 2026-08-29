import { IntegrationEventService } from "@/application/services/integration-event.service";
import { getRepositories } from "@/data/repository-provider";

let cached: IntegrationEventService | null = null;

export function getIntegrationEventService(): IntegrationEventService {
  if (!cached) cached = new IntegrationEventService(getRepositories().integrationEvent);
  return cached;
}

export function __resetIntegrationEventServiceForTests(): void {
  cached = null;
}
