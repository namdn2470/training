export type ReportDateRange = { from: string; to: string };

export interface ReportSummary {
  classes: number;
  studentsCount: number;
  completed: number;
  certsIssued: number;
  plansCount: number;
  overdue: number;
}

export interface MonthlyBucket {
  m: string;
  month: number;
  classes: number;
  students: number;
}

export interface FacilityDistributionItem {
  id: string;
  name: string;
  value: number;
  pct: number;
}

export interface FacilityDistribution {
  items: FacilityDistributionItem[];
  total: number;
}

export interface UpcomingClassRow {
  code: string;
  name: string;
  date: string;
  lecturer: string;
  status: string;
}

export interface RecentEnrollmentRow {
  time: string;
  content: string;
  unit: string;
  performer: string;
}

export interface UnitStatRow {
  code: string;
  name: string;
  level: string;
  plans: number;
  recs: number;
}

export interface ReportsRepository {
  getSummary(tenantId: string, range: ReportDateRange): Promise<ReportSummary>;
  getMonthlySeries(tenantId: string, year: number): Promise<MonthlyBucket[]>;
  getFacilityDistribution(tenantId: string, range: ReportDateRange): Promise<FacilityDistribution>;
  getUpcomingClasses(tenantId: string, limit: number): Promise<UpcomingClassRow[]>;
  getRecentEnrollments(tenantId: string, limit: number): Promise<RecentEnrollmentRow[]>;
  getUnitStats(tenantId: string, range: ReportDateRange): Promise<UnitStatRow[]>;
}
