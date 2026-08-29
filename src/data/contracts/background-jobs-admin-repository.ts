export const BACKGROUND_JOB_ADMIN_TABLES = [
  "background_jobs",
  "background_job_attempts",
  "background_job_schedules",
  "background_job_types",
  "background_workers",
] as const;

export type BackgroundJobAdminTable = (typeof BACKGROUND_JOB_ADMIN_TABLES)[number];

export type BackgroundJobAdminRow = Record<string, unknown>;

export interface BackgroundJobAdminListOptions {
  readonly order?: string;
  readonly limit?: number;
}

export interface BackgroundJobsAdminRepository {
  listRows(
    table: BackgroundJobAdminTable,
    options?: BackgroundJobAdminListOptions,
  ): Promise<readonly BackgroundJobAdminRow[]>;
  getStatusCounts(): Promise<Readonly<Record<string, number>>>;
}
