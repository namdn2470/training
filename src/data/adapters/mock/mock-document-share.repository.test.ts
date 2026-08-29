import { describe, it, expect } from "vitest";
import { createMockDocumentShareRepository } from "@/data/adapters/mock/mock-document-share.repository";

describe("mock-document-share CRUD", () => {
  it("inserts, lists, updates note/expiry, and ignores tenant hijack", async () => {
    const repo = createMockDocumentShareRepository();
    await repo.insert({
      document_id: "doc-1",
      tenant_id: "tenant-1",
      subject_type: "ROLE",
      subject_id: "role-1",
      note: "lần 1",
      expires_at: null,
    });
    const [row] = await repo.listForDocument("doc-1");
    expect(row.note).toBe("lần 1");

    await repo.update(row.id, { note: "lần 2", expires_at: "2026-12-31T00:00:00.000Z" });
    const updated = await repo.getById(row.id);
    expect(updated?.note).toBe("lần 2");
    expect(updated?.expires_at).toBe("2026-12-31T00:00:00.000Z");
    expect(updated?.tenant_id).toBe("tenant-1");
    expect(updated?.subject_id).toBe("role-1");

    await repo.update(row.id, {
      note: "x",
      tenant_id: "hijack",
      subject_id: "other",
    } as never);
    const after = await repo.getById(row.id);
    expect(after?.note).toBe("x");
    expect(after?.tenant_id).toBe("tenant-1");
    expect(after?.subject_id).toBe("role-1");

    await repo.deleteById(row.id);
    expect(await repo.listForDocument("doc-1")).toHaveLength(0);
  });
});
