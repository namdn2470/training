import {
  createOrganizationService,
  type OrganizationService,
} from "@/application/services/organization.service";
import { getRepositories } from "@/data/repository-provider";

let cached: OrganizationService | undefined;

export function getOrganizationService(): OrganizationService {
  if (!cached) cached = createOrganizationService(getRepositories().organization);
  return cached;
}

export function __resetOrganizationServiceForTests(): void {
  cached = undefined;
}
