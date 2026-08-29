import { BackgroundJobService } from "@/application/services/background-job.service";
import { getRepositories } from "@/data/repository-provider";

let cached: BackgroundJobService | null = null;

export function getBackgroundJobService(): BackgroundJobService {
  if (!cached) cached = new BackgroundJobService(getRepositories().backgroundJob);
  return cached;
}

export function __resetBackgroundJobServiceForTests(): void {
  cached = null;
}
