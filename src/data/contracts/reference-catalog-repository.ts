/**
 * Repository contract for the Reference Catalog admin surface (groups + items).
 *
 * Distinct from `ReferenceRepository` (Application/Domain-layer paginated
 * read using Domain entities). This contract mirrors the raw catalog table
 * shapes used by admin CRUD hooks. Contains no Supabase / PostgREST types.
 */

export type ReferenceStatus = "ACTIVE" | "INACTIVE";

export interface ReferenceGroupRecord {
  id: string;
  tenant_id: string | null;
  key: string;
  name: string;
  description: string | null;
  sort_order: number;
  status: ReferenceStatus;
  created_at: string;
  updated_at: string;
}

export interface ReferenceItemRecord {
  id: string;
  tenant_id: string | null;
  group_key: string;
  code: string;
  name: string;
  description: string | null;
  sort_order: number;
  status: ReferenceStatus;
  created_at: string;
  updated_at: string;
}

export interface UpsertReferenceGroupValues {
  id?: string;
  key: string;
  name: string;
  description?: string | null;
  sort_order?: number;
  status?: ReferenceStatus;
  tenant_id?: string | null;
}

export interface UpsertReferenceItemValues {
  id?: string;
  group_key: string;
  code: string;
  name: string;
  description?: string | null;
  sort_order?: number;
  status?: ReferenceStatus;
  tenant_id?: string | null;
}

export interface ReferenceItemsPageQuery {
  groupKey: string;
  search?: string;
  sortKey?: "sort_order" | "code" | "name" | "status" | "updated_at";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
  status?: ReferenceStatus | "ALL";
}

export interface ReferenceItemsPageResult {
  rows: ReferenceItemRecord[];
  total: number;
}

export interface ReferenceCatalogRepository {
  // Groups
  listGroups(opts?: { onlyActive?: boolean }): Promise<ReferenceGroupRecord[]>;
  upsertGroup(values: UpsertReferenceGroupValues): Promise<ReferenceGroupRecord | null>;
  deleteGroup(id: string): Promise<void>;

  // Items
  listItems(groupKey?: string): Promise<ReferenceItemRecord[]>;
  listItemsPage(query: ReferenceItemsPageQuery): Promise<ReferenceItemsPageResult>;
  upsertItem(values: UpsertReferenceItemValues): Promise<ReferenceItemRecord | null>;
  deleteItem(id: string): Promise<void>;
}
