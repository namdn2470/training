import { describe, it, expect } from "vitest";
import { mapReferenceRow, mapReferenceRows } from "./reference.mapper";

const valid = {
  id: "id-1",
  code: "CME",
  name: "Đào tạo liên tục",
  status: "ACTIVE",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

describe("mapReferenceRow", () => {
  it("maps a valid row to camelCase domain", () => {
    expect(mapReferenceRow(valid)).toEqual({
      id: "id-1",
      code: "CME",
      name: "Đào tạo liên tục",
      status: "ACTIVE",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    });
  });

  it("rejects rows with invalid status", () => {
    expect(mapReferenceRow({ ...valid, status: "WEIRD" })).toBeNull();
  });

  it("rejects rows with missing required fields", () => {
    expect(mapReferenceRow({ ...valid, id: "" })).toBeNull();
    expect(mapReferenceRow({ ...valid, code: undefined })).toBeNull();
  });

  it("ignores unknown fields and does not leak them", () => {
    const mapped = mapReferenceRow({ ...valid, tenant_id: "leak", internal: 1 });
    expect(mapped).not.toBeNull();
    expect(Object.keys(mapped!)).not.toContain("tenant_id");
    expect(Object.keys(mapped!)).not.toContain("internal");
  });

  it("returns null for non-objects", () => {
    expect(mapReferenceRow(null)).toBeNull();
    expect(mapReferenceRow("not an object")).toBeNull();
  });
});

describe("mapReferenceRows", () => {
  it("filters out invalid rows silently", () => {
    const rows = [valid, { ...valid, id: "" }, { ...valid, id: "id-2" }];
    const out = mapReferenceRows(rows);
    expect(out.map((r) => r.id)).toEqual(["id-1", "id-2"]);
  });
});
