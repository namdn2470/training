import { describe, it, expect } from "vitest";
import { createMockReferenceRepository } from "./mock-reference.repository";
import { canonicalizeListInput } from "@/application/services/reference.service";

describe("MockReferenceRepository", () => {
  const repo = createMockReferenceRepository();

  it("lists items paginated", async () => {
    const r = await repo.list(canonicalizeListInput({ page: 1, pageSize: 2 }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.items.length).toBe(2);
    expect(r.value.pageInfo.totalItems).toBeGreaterThanOrEqual(3);
  });

  it("filters by status", async () => {
    const r = await repo.list(
      canonicalizeListInput({ page: 1, pageSize: 100, status: "INACTIVE" }),
    );
    if (!r.ok) throw new Error("expected ok");
    expect(r.value.items.every((i) => i.status === "INACTIVE")).toBe(true);
  });

  it("supports free-text search", async () => {
    const r = await repo.list(canonicalizeListInput({ page: 1, pageSize: 100, query: "Hội" }));
    if (!r.ok) throw new Error("expected ok");
    expect(r.value.items.some((i) => i.name.includes("Hội"))).toBe(true);
  });

  it("sorts by name desc", async () => {
    const r = await repo.list(
      canonicalizeListInput({ page: 1, pageSize: 100, sort: { field: "name", direction: "desc" } }),
    );
    if (!r.ok) throw new Error("expected ok");
    const names = r.value.items.map((i) => i.name);
    const sorted = [...names].sort().reverse();
    expect(names).toEqual(sorted);
  });

  it("returns null for unknown id via getById", async () => {
    const r = await repo.getById("nope");
    if (!r.ok) throw new Error("expected ok");
    expect(r.value).toBeNull();
  });
});
