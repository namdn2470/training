import { describe, it, expect } from "vitest";
import {
  mapDepartmentRow,
  mapFacilityRow,
  mapMembershipRow,
  mapTenantRow,
} from "./organization.mapper";

const now = "2026-08-01T00:00:00.000Z";

describe("tenant mapper", () => {
  it("maps a valid row", () => {
    const t = mapTenantRow({
      id: "t1",
      code: "T1",
      name: "T1 Name",
      short_name: null,
      status: "ACTIVE",
      default_locale: "vi",
      timezone: "Asia/Ho_Chi_Minh",
      created_at: now,
      updated_at: now,
      row_version: 1,
    });
    expect(t?.id).toBe("t1");
    expect(t?.status).toBe("ACTIVE");
  });
  it("rejects invalid status", () => {
    expect(
      mapTenantRow({
        id: "t1",
        code: "T1",
        name: "N",
        status: "BOGUS",
        default_locale: "vi",
        timezone: "x",
        created_at: now,
        updated_at: now,
      }),
    ).toBeNull();
  });
  it("rejects missing fields", () => {
    expect(mapTenantRow({})).toBeNull();
  });
});

describe("facility mapper", () => {
  it("maps a valid row", () => {
    const f = mapFacilityRow({
      id: "f1",
      tenant_id: "t1",
      code: "F1",
      name: "F1",
      short_name: null,
      facility_type: "HOSPITAL",
      status: "ACTIVE",
      province_code: null,
      timezone: "x",
      created_at: now,
      updated_at: now,
      row_version: 1,
    });
    expect(f?.facilityType).toBe("HOSPITAL");
  });
  it("rejects unknown facility_type", () => {
    expect(
      mapFacilityRow({
        id: "f",
        tenant_id: "t",
        code: "F",
        name: "F",
        facility_type: "SPACESHIP",
        status: "ACTIVE",
        timezone: "x",
        created_at: now,
        updated_at: now,
      }),
    ).toBeNull();
  });
});

describe("department mapper", () => {
  it("maps a valid row", () => {
    const d = mapDepartmentRow({
      id: "d1",
      tenant_id: "t1",
      facility_id: "f1",
      parent_department_id: null,
      code: "D1",
      name: "D1",
      short_name: null,
      department_type: "CLINICAL",
      status: "ACTIVE",
      path: "d1",
      depth: 0,
      sort_order: 0,
      created_at: now,
      updated_at: now,
      row_version: 1,
    });
    expect(d?.depth).toBe(0);
  });
});

describe("membership mapper", () => {
  it("maps a valid row", () => {
    const m = mapMembershipRow({
      id: "m1",
      tenant_id: "t1",
      user_id: "u1",
      facility_id: null,
      department_id: null,
      membership_type: "STAFF",
      is_primary: true,
      status: "ACTIVE",
      valid_from: null,
      valid_to: null,
      created_at: now,
      updated_at: now,
      row_version: 1,
    });
    expect(m?.isPrimary).toBe(true);
  });
  it("rejects unknown membership_type", () => {
    expect(
      mapMembershipRow({
        id: "m",
        tenant_id: "t",
        user_id: "u",
        membership_type: "BOSS",
        is_primary: false,
        status: "ACTIVE",
        created_at: now,
        updated_at: now,
      }),
    ).toBeNull();
  });
});
