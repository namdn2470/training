import { IdentityAccessService } from "@/application/services/identity-access.service";
import { getRepositories } from "@/data/repository-provider";

let cached: IdentityAccessService | null = null;

export function getIdentityAccessService(): IdentityAccessService {
  if (!cached) {
    cached = new IdentityAccessService(getRepositories().identityAccess);
  }
  return cached;
}

export function __resetIdentityAccessServiceForTests(): void {
  cached = null;
}
