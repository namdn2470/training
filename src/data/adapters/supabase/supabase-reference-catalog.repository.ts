import type {
  ReferenceCatalogRepository,
  ReferenceGroupRecord,
  ReferenceItemRecord,
  ReferenceItemsPageQuery,
  ReferenceItemsPageResult,
  UpsertReferenceGroupValues,
  UpsertReferenceItemValues,
} from "@/data/contracts/reference-catalog-repository";
import { supabaseClient } from "@/data/client/supabase-client";

const GROUPS = "reference_groups";
const ITEMS = "reference_items";

/**
 * Supabase-backed adapter for ReferenceCatalogRepository. Groups + items CRUD
 * share this repository since RLS grants all four ops to `authenticated`; the
 * catalog admin surface is app-permission-gated, not DB-role-gated.
 *
 * The raw table shape is preserved verbatim (matches hook contract 1:1);
 * mapping to a Domain shape belongs to the read-only ReferenceRepository /
 * ReferenceService pair, not to this admin CRUD adapter.
 */
export function createSupabaseReferenceCatalogRepository(): ReferenceCatalogRepository {
  // reference_groups / reference_items are not in the generated Database types.
  // Widen inside the factory (not at module scope — top-level supabaseClient
  // access breaks the lazy Proxy under partial vitest mocks / SSR init).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = () => supabaseClient as any;

  return {
    async listGroups(opts): Promise<ReferenceGroupRecord[]> {
      let q = client()
        .from(GROUPS)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("key", { ascending: true });
      if (opts?.onlyActive) q = q.eq("status", "ACTIVE");
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ReferenceGroupRecord[];
    },

    async upsertGroup(input: UpsertReferenceGroupValues): Promise<ReferenceGroupRecord | null> {
      const payload = {
        key: input.key.trim(),
        name: input.name.trim(),
        description: input.description ?? null,
        sort_order: input.sort_order ?? 0,
        status: input.status ?? "ACTIVE",
        tenant_id: input.tenant_id ?? null,
      };
      if (input.id) {
        const { data, error } = await client()
          .from(GROUPS)
          .update(payload)
          .eq("id", input.id)
          .select()
          .maybeSingle();
        if (error) throw error;
        return (data ?? null) as ReferenceGroupRecord | null;
      }
      const { data, error } = await client().from(GROUPS).insert(payload).select().maybeSingle();
      if (error) throw error;
      return (data ?? null) as ReferenceGroupRecord | null;
    },

    async deleteGroup(id: string): Promise<void> {
      const { error } = await client().from(GROUPS).delete().eq("id", id);
      if (error) throw error;
    },

    async listItems(groupKey?: string): Promise<ReferenceItemRecord[]> {
      let q = client()
        .from(ITEMS)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("code", { ascending: true });
      if (groupKey) q = q.eq("group_key", groupKey);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ReferenceItemRecord[];
    },

    async listItemsPage(query: ReferenceItemsPageQuery): Promise<ReferenceItemsPageResult> {
      const {
        groupKey,
        search = "",
        sortKey = "sort_order",
        sortDir = "asc",
        page = 1,
        pageSize = 20,
        status = "ALL",
      } = query;
      const searchTrim = search.trim();
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let q = client().from(ITEMS).select("*", { count: "exact" }).eq("group_key", groupKey);
      if (status !== "ALL") q = q.eq("status", status);
      if (searchTrim) {
        const like = `%${searchTrim.replace(/[%_]/g, (m: string) => `\\${m}`)}%`;
        q = q.or(`code.ilike.${like},name.ilike.${like}`);
      }
      q = q.order(sortKey, { ascending: sortDir === "asc" });
      if (sortKey !== "code") q = q.order("code", { ascending: true });
      q = q.range(from, to);

      const { data, error, count } = await q;
      if (error) throw error;
      return { rows: (data ?? []) as ReferenceItemRecord[], total: count ?? 0 };
    },

    async upsertItem(input: UpsertReferenceItemValues): Promise<ReferenceItemRecord | null> {
      const payload = {
        group_key: input.group_key,
        code: input.code.trim(),
        name: input.name.trim(),
        description: input.description ?? null,
        sort_order: input.sort_order ?? 0,
        status: input.status ?? "ACTIVE",
        tenant_id: input.tenant_id ?? null,
      };
      if (input.id) {
        const { data, error } = await client()
          .from(ITEMS)
          .update(payload)
          .eq("id", input.id)
          .select()
          .maybeSingle();
        if (error) throw error;
        return (data ?? null) as ReferenceItemRecord | null;
      }
      const { data, error } = await client().from(ITEMS).insert(payload).select().maybeSingle();
      if (error) throw error;
      return (data ?? null) as ReferenceItemRecord | null;
    },

    async deleteItem(id: string): Promise<void> {
      const { error } = await client().from(ITEMS).delete().eq("id", id);
      if (error) throw error;
    },
  };
}
