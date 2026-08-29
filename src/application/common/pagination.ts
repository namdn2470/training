export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const MIN_PAGE = 1;

export interface PageRequest {
  page: number;
  pageSize: number;
}

export interface PageInfo {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PageResult<T> {
  items: readonly T[];
  pageInfo: PageInfo;
}

/** Clamp a caller-supplied PageRequest to safe bounds. Never trusts UI input. */
export function normalizePageRequest(input: Partial<PageRequest> | undefined): PageRequest {
  const rawPage = Number(input?.page ?? MIN_PAGE);
  const rawSize = Number(input?.pageSize ?? DEFAULT_PAGE_SIZE);
  const page = Number.isFinite(rawPage) && rawPage >= MIN_PAGE ? Math.floor(rawPage) : MIN_PAGE;
  const size =
    Number.isFinite(rawSize) && rawSize >= 1
      ? Math.min(Math.floor(rawSize), MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;
  return { page, pageSize: size };
}

export function makePageInfo(page: number, pageSize: number, totalItems: number): PageInfo {
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
  };
}
