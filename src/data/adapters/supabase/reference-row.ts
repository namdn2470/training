/**
 * Database row shape for the reference-item table (snake_case). Kept isolated
 * from the domain model — never leaked outside the adapter/mapper boundary.
 */
export interface ReferenceRow {
  id: string;
  code: string;
  name: string;
  status: string;
  created_at: string;
  updated_at: string;
}
