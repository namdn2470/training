import type {
  ReferenceCatalogRepository,
  ReferenceGroupRecord,
  ReferenceItemRecord,
  ReferenceItemsPageQuery,
  ReferenceItemsPageResult,
  UpsertReferenceGroupValues,
  UpsertReferenceItemValues,
} from "@/data/contracts/reference-catalog-repository";

export interface MockReferenceCatalogSeed {
  groups?: ReferenceGroupRecord[];
  items?: ReferenceItemRecord[];
}

export function createMockReferenceCatalogRepository(
  seed: MockReferenceCatalogSeed = {},
): ReferenceCatalogRepository {
  const groups: ReferenceGroupRecord[] = [...(seed.groups ?? [])];
  const items: ReferenceItemRecord[] = [...(seed.items ?? [])];
  const now = () => new Date().toISOString();

  return {
    async listGroups(opts): Promise<ReferenceGroupRecord[]> {
      let rows = [...groups];
      if (opts?.onlyActive) rows = rows.filter((g) => g.status === "ACTIVE");
      rows.sort((a, b) => a.sort_order - b.sort_order || a.key.localeCompare(b.key));
      return rows;
    },

    async upsertGroup(input: UpsertReferenceGroupValues): Promise<ReferenceGroupRecord | null> {
      if (input.id) {
        const idx = groups.findIndex((g) => g.id === input.id);
        if (idx < 0) return null;
        groups[idx] = {
          ...groups[idx],
          key: input.key.trim(),
          name: input.name.trim(),
          description: input.description ?? null,
          sort_order: input.sort_order ?? 0,
          status: input.status ?? "ACTIVE",
          tenant_id: input.tenant_id ?? null,
          updated_at: now(),
        };
        return groups[idx];
      }
      const record: ReferenceGroupRecord = {
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id ?? null,
        key: input.key.trim(),
        name: input.name.trim(),
        description: input.description ?? null,
        sort_order: input.sort_order ?? 0,
        status: input.status ?? "ACTIVE",
        created_at: now(),
        updated_at: now(),
      };
      groups.push(record);
      return record;
    },

    async deleteGroup(id: string): Promise<void> {
      const idx = groups.findIndex((g) => g.id === id);
      if (idx >= 0) groups.splice(idx, 1);
    },

    async listItems(groupKey?: string): Promise<ReferenceItemRecord[]> {
      let rows = [...items];
      if (groupKey) rows = rows.filter((i) => i.group_key === groupKey);
      rows.sort((a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code));
      return rows;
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
      let rows = items.filter((i) => i.group_key === groupKey);
      if (status !== "ALL") rows = rows.filter((i) => i.status === status);
      const s = search.trim().toLowerCase();
      if (s)
        rows = rows.filter(
          (i) => i.code.toLowerCase().includes(s) || i.name.toLowerCase().includes(s),
        );
      rows.sort((a, b) => {
        const av = a[sortKey] as string | number;
        const bv = b[sortKey] as string | number;
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return sortDir === "asc" ? cmp : -cmp;
      });
      const total = rows.length;
      const from = (page - 1) * pageSize;
      return { rows: rows.slice(from, from + pageSize), total };
    },

    async upsertItem(input: UpsertReferenceItemValues): Promise<ReferenceItemRecord | null> {
      if (input.id) {
        const idx = items.findIndex((i) => i.id === input.id);
        if (idx < 0) return null;
        items[idx] = {
          ...items[idx],
          group_key: input.group_key,
          code: input.code.trim(),
          name: input.name.trim(),
          description: input.description ?? null,
          sort_order: input.sort_order ?? 0,
          status: input.status ?? "ACTIVE",
          tenant_id: input.tenant_id ?? null,
          updated_at: now(),
        };
        return items[idx];
      }
      const record: ReferenceItemRecord = {
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id ?? null,
        group_key: input.group_key,
        code: input.code.trim(),
        name: input.name.trim(),
        description: input.description ?? null,
        sort_order: input.sort_order ?? 0,
        status: input.status ?? "ACTIVE",
        created_at: now(),
        updated_at: now(),
      };
      items.push(record);
      return record;
    },

    async deleteItem(id: string): Promise<void> {
      const idx = items.findIndex((i) => i.id === id);
      if (idx >= 0) items.splice(idx, 1);
    },
  };
}
