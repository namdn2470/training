import { supabaseClient } from "@/data/client/supabase-client";
import type {
  BackgroundJobAdminListOptions,
  BackgroundJobAdminRow,
  BackgroundJobAdminTable,
  BackgroundJobsAdminRepository,
} from "@/data/contracts/background-jobs-admin-repository";

export function createSupabaseBackgroundJobsAdminRepository(): BackgroundJobsAdminRepository {
  return {
    async listRows(
      table: BackgroundJobAdminTable,
      options: BackgroundJobAdminListOptions = {},
    ): Promise<readonly BackgroundJobAdminRow[]> {
      const client = supabaseClient;
      let query = client
        .from(table)
        .select("*")
        .limit(options.limit ?? 200);
      if (options.order) query = query.order(options.order, { ascending: false });
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as BackgroundJobAdminRow[];
    },
    async getStatusCounts(): Promise<Readonly<Record<string, number>>> {
      const { data, error } = await supabaseClient
        .from("background_jobs")
        .select("status")
        .limit(1000);
      if (error) throw new Error(error.message);
      const counts: Record<string, number> = {};
      ((data ?? []) as Array<{ status: string | null }>).forEach((r) => {
        const s = r.status ?? "UNKNOWN";
        counts[s] = (counts[s] ?? 0) + 1;
      });
      return counts;
    },
  };
}
