import { AuditService } from "@/application/services/audit.service";
import { getRepositories } from "@/data/repository-provider";

let cached: AuditService | null = null;

export function getAuditService(): AuditService {
  if (!cached) cached = new AuditService(getRepositories().audit);
  return cached;
}

export function __resetAuditServiceForTests(): void {
  cached = null;
}
