import type { EntityId, ReferenceItem } from "@/domain";
import {
  err,
  makeError,
  normalizePageRequest,
  makePageInfo,
  ok,
  type PageResult,
  type Result,
} from "@/application/common";
import type { ListReferencesInput } from "@/application/dto/reference";
import type { ReferenceRepository } from "@/data/contracts";
import { supabaseClient } from "@/data/client/supabase-client";
import { mapReferenceRow, mapReferenceRows } from "@/data/mappers/reference.mapper";
import { mapSupabaseError } from "./map-supabase-error";

const TABLE = "reference_items";
const COLUMNS = "id, code, name, status, created_at, updated_at";

/**
 * Supabase-backed adapter for ReferenceRepository. Never falls back to mock
 * data; when the backing table is not yet provisioned the error normalizer
 * surfaces a sanitized code and the UI shows an integration-pending state.
 */
export function createSupabaseReferenceRepository(): ReferenceRepository {
  async function list(input: ListReferencesInput): Promise<Result<PageResult<ReferenceItem>>> {
    const { page, pageSize } = normalizePageRequest(input);
    try {
      // The reference_items table is not yet in the generated Database types.
      // Widen the client so the adapter can query it without introducing an "any" cast at call sites.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const client = supabaseClient as any;
      let q = client.from(TABLE).select(COLUMNS, { count: "exact" });

      if (input.status) q = q.eq("status", input.status);
      if (input.query) {
        const term = input.query.replace(/[%_]/g, "");
        q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%`);
      }

      const sortField = mapSortField(input.sort?.field);
      const ascending = input.sort?.direction !== "desc";
      q = q.order(sortField, { ascending });

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      q = q.range(from, to);

      const { data, error, count } = await q;
      if (error) return err(mapSupabaseError(error));

      const items = mapReferenceRows(Array.isArray(data) ? data : []);
      return ok({
        items,
        pageInfo: makePageInfo(page, pageSize, count ?? items.length),
      });
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  async function getById(id: EntityId): Promise<Result<ReferenceItem | null>> {
    if (typeof id !== "string" || id.length === 0) {
      return err(makeError("VALIDATION_ERROR"));
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const client = supabaseClient as any;
      const { data, error } = await client.from(TABLE).select(COLUMNS).eq("id", id).maybeSingle();

      if (error) return err(mapSupabaseError(error));
      if (!data) return ok(null);
      const mapped = mapReferenceRow(data);
      if (!mapped) return err(makeError("INTERNAL_ERROR"));
      return ok(mapped);
    } catch (e) {
      return err(mapSupabaseError(e));
    }
  }

  return { list, getById };
}

const SORT_ALLOWLIST: Readonly<Record<string, string>> = {
  code: "code",
  name: "name",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

function mapSortField(field: string | undefined): string {
  if (field && field in SORT_ALLOWLIST) return SORT_ALLOWLIST[field];
  return "code";
}
