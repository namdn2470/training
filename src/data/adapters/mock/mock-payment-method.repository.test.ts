import { describe, it, expect } from "vitest";
import {
  createMockPaymentMethodRepository,
  DEFAULT_PAYMENT_METHODS,
} from "./mock-payment-method.repository";

describe("MockPaymentMethodRepository", () => {
  it("initializes with default payment methods", async () => {
    const repo = createMockPaymentMethodRepository();
    const list = await repo.list();
    expect(list.length).toBe(DEFAULT_PAYMENT_METHODS.length);
    expect(list.some((m) => m.code === "VIETQR")).toBe(true);
    expect(list.some((m) => m.code === "VNPAY")).toBe(true);
    expect(list.some((m) => m.code === "MOMO")).toBe(true);
  });

  it("lists enabled methods correctly", async () => {
    const repo = createMockPaymentMethodRepository();
    const enabled = await repo.listEnabled();
    expect(enabled.every((m) => m.enabled)).toBe(true);
  });

  it("allows toggling enabled status", async () => {
    const repo = createMockPaymentMethodRepository();
    const listBefore = await repo.list();
    const target = listBefore[0];
    await repo.setEnabled(target.id, false);

    const listAfter = await repo.list();
    const updated = listAfter.find((m) => m.id === target.id);
    expect(updated?.enabled).toBe(false);

    const enabledList = await repo.listEnabled();
    expect(enabledList.some((m) => m.id === target.id)).toBe(false);
  });

  it("upserts and updates existing method", async () => {
    const repo = createMockPaymentMethodRepository();
    const list = await repo.list();
    const target = list[0];

    const updated = await repo.upsert({
      id: target.id,
      code: target.code,
      name: "Tên mới cập nhật",
      kind: target.kind,
      enabled: true,
      account_no: "1234567890",
      account_name: "NGUOI NHAN MOI",
    });

    expect(updated?.name).toBe("Tên mới cập nhật");
    expect(updated?.account_no).toBe("1234567890");
  });

  it("creates a new payment method", async () => {
    const repo = createMockPaymentMethodRepository();
    const created = await repo.upsert({
      code: "NEW_GATEWAY",
      name: "Cổng thanh toán mới",
      kind: "CARD",
      enabled: true,
      sort_order: 99,
      instructions: "Hướng dẫn thanh toán mới",
    });

    expect(created).not.toBeNull();
    expect(created?.code).toBe("NEW_GATEWAY");

    const all = await repo.list();
    expect(all.some((m) => m.code === "NEW_GATEWAY")).toBe(true);
  });

  it("removes a payment method", async () => {
    const repo = createMockPaymentMethodRepository();
    const list = await repo.list();
    const target = list[list.length - 1];

    await repo.remove(target.id);
    const after = await repo.list();
    expect(after.some((m) => m.id === target.id)).toBe(false);
  });
});
