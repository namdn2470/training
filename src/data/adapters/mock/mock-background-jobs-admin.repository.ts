import type {
  BackgroundJobAdminRow,
  BackgroundJobsAdminRepository,
} from "@/data/contracts/background-jobs-admin-repository";

export function createMockBackgroundJobsAdminRepository(): BackgroundJobsAdminRepository {
  return {
    async listRows(): Promise<readonly BackgroundJobAdminRow[]> {
      return [];
    },
    async getStatusCounts(): Promise<Readonly<Record<string, number>>> {
      return {};
    },
  };
}
