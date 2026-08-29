import { describe, expect, it } from "vitest";
import { createMockReferenceCatalogRepository } from "./mock-reference-catalog.repository";

describe("MockReferenceCatalogRepository", () => {
  it("upserts a group and lists onlyActive", async () => {
    const repo = createMockReferenceCatalogRepository();
    await repo.upsertGroup({ key: "A", name: "A", status: "ACTIVE" });
    await repo.upsertGroup({ key: "B", name: "B", status: "INACTIVE" });
    const rows = await repo.listGroups({ onlyActive: true });
    expect(rows).toHaveLength(1);
    expect(rows[0].key).toBe("A");
  });

  it("upserts, paginates, filters and deletes an item", async () => {
    const repo = createMockReferenceCatalogRepository();
    const g = await repo.upsertGroup({ key: "GRP", name: "G" });
    expect(g).not.toBeNull();
    await repo.upsertItem({ group_key: "GRP", code: "X1", name: "Alpha" });
    await repo.upsertItem({ group_key: "GRP", code: "X2", name: "Beta", status: "INACTIVE" });
    const page = await repo.listItemsPage({ groupKey: "GRP", status: "ACTIVE" });
    expect(page.total).toBe(1);
    expect(page.rows[0].code).toBe("X1");

    const all = await repo.listItems("GRP");
    expect(all).toHaveLength(2);
    await repo.deleteItem(all[0].id);
    expect(await repo.listItems("GRP")).toHaveLength(1);
  });

  it("updates a group in place", async () => {
    const repo = createMockReferenceCatalogRepository();
    const g = await repo.upsertGroup({ key: "K", name: "N1" });
    const updated = await repo.upsertGroup({ id: g!.id, key: "K", name: "N2" });
    expect(updated?.name).toBe("N2");
    await repo.deleteGroup(g!.id);
    expect(await repo.listGroups()).toHaveLength(0);
  });
});
