import type { EntityId, ReferenceItem, ReferenceSortField } from "@/domain";
import {
  makePageInfo,
  normalizePageRequest,
  ok,
  type PageResult,
  type Result,
} from "@/application/common";
import type { ListReferencesInput } from "@/application/dto/reference";
import type { ReferenceRepository } from "@/data/contracts";

const SEED: ReadonlyArray<ReferenceItem> = Object.freeze([
  {
    id: "ref-cme",
    code: "CME",
    name: "Đào tạo liên tục",
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "ref-tap",
    code: "TAP",
    name: "Tập huấn",
    status: "ACTIVE",
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "ref-hth",
    code: "HTH",
    name: "Hội thảo",
    status: "ACTIVE",
    createdAt: "2026-01-03T00:00:00.000Z",
    updatedAt: "2026-01-03T00:00:00.000Z",
  },
  {
    id: "ref-ldg",
    code: "LDG",
    name: "Lớp đào tạo dài hạn",
    status: "INACTIVE",
    createdAt: "2026-01-04T00:00:00.000Z",
    updatedAt: "2026-01-04T00:00:00.000Z",
  },
]);

export interface MockReferenceRepositoryOptions {
  readonly items?: ReadonlyArray<ReferenceItem>;
}

export function createMockReferenceRepository(
  options: MockReferenceRepositoryOptions = {},
): ReferenceRepository {
  const source: ReadonlyArray<ReferenceItem> = Object.freeze(
    (options.items ?? SEED).map((i) => ({ ...i })),
  );

  async function list(input: ListReferencesInput): Promise<Result<PageResult<ReferenceItem>>> {
    const { page, pageSize } = normalizePageRequest(input);

    let items = source.slice();
    if (input.status) items = items.filter((i) => i.status === input.status);
    if (input.query) {
      const q = input.query.toLowerCase();
      items = items.filter(
        (i) => i.code.toLowerCase().includes(q) || i.name.toLowerCase().includes(q),
      );
    }

    if (input.sort) {
      const field: ReferenceSortField = input.sort.field;
      const dir = input.sort.direction === "desc" ? -1 : 1;
      items.sort((a, b) => {
        const av = a[field];
        const bv = b[field];
        if (av < bv) return -1 * dir;
        if (av > bv) return 1 * dir;
        return 0;
      });
    } else {
      items.sort((a, b) => a.code.localeCompare(b.code));
    }

    const totalItems = items.length;
    const start = (page - 1) * pageSize;
    const paged = items.slice(start, start + pageSize);

    return ok({ items: paged, pageInfo: makePageInfo(page, pageSize, totalItems) });
  }

  async function getById(id: EntityId): Promise<Result<ReferenceItem | null>> {
    const found = source.find((i) => i.id === id) ?? null;
    return ok(found);
  }

  return { list, getById };
}
