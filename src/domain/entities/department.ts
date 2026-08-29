import type { EntityId } from "../common/ids";

export type DepartmentStatus = "ACTIVE" | "INACTIVE";
export type DepartmentType =
  "CLINICAL" | "PARACLINICAL" | "ADMINISTRATIVE" | "TRAINING" | "REFERRAL_SUPPORT" | "OTHER";

export interface Department {
  id: EntityId;
  tenantId: EntityId;
  facilityId: EntityId;
  parentDepartmentId: EntityId | null;
  code: string;
  name: string;
  shortName: string | null;
  departmentType: DepartmentType;
  status: DepartmentStatus;
  path: string;
  depth: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export interface DepartmentTreeNode extends Department {
  children: DepartmentTreeNode[];
}

export function isDepartmentStatus(v: unknown): v is DepartmentStatus {
  return v === "ACTIVE" || v === "INACTIVE";
}

export function isDepartmentType(v: unknown): v is DepartmentType {
  return (
    v === "CLINICAL" ||
    v === "PARACLINICAL" ||
    v === "ADMINISTRATIVE" ||
    v === "TRAINING" ||
    v === "REFERRAL_SUPPORT" ||
    v === "OTHER"
  );
}

/**
 * Build an in-memory tree from a flat department list. Deterministic order:
 * sort_order asc, then code asc. Nodes whose parent is not in the input are
 * treated as roots (defensive against RLS-filtered fetches).
 */
export function buildDepartmentTree(items: readonly Department[]): DepartmentTreeNode[] {
  const byId = new Map<string, DepartmentTreeNode>();
  for (const d of items) byId.set(d.id, { ...d, children: [] });
  const roots: DepartmentTreeNode[] = [];
  for (const node of byId.values()) {
    if (node.parentDepartmentId && byId.has(node.parentDepartmentId)) {
      byId.get(node.parentDepartmentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const cmp = (a: DepartmentTreeNode, b: DepartmentTreeNode) =>
    a.sortOrder - b.sortOrder || a.code.localeCompare(b.code);
  const sortRec = (nodes: DepartmentTreeNode[]) => {
    nodes.sort(cmp);
    for (const n of nodes) sortRec(n.children);
  };
  sortRec(roots);
  return roots;
}
