import { describe, expect, it } from "vitest";
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  parseDateValue,
  parseTypedDate,
  parseTypedDateTime,
  toIsoDate,
  toIsoDateTime,
} from "./date-input";

describe("date-input", () => {
  it("parses yyyy-mm-dd and ISO datetime", () => {
    const d = parseDateValue("2026-08-17");
    expect(d).toBeDefined();
    expect(toIsoDate(d!)).toBe("2026-08-17");

    const dt = parseDateValue("2026-08-17T14:30:00.000Z");
    expect(dt).toBeDefined();
    expect(formatDateTimeDisplay(dt!)).toMatch(/17\/08\/2026/);
  });

  it("parses typed dd/mm/yyyy and dd/mm/yyyy HH:mm", () => {
    const d = parseTypedDate("17/08/2026");
    expect(d).toBeDefined();
    expect(formatDateDisplay(d!)).toBe("17/08/2026");

    const dt = parseTypedDateTime("17/08/2026 14:30");
    expect(dt).toBeDefined();
    expect(dt!.getHours()).toBe(14);
    expect(dt!.getMinutes()).toBe(30);
    expect(toIsoDateTime(dt!)).toBe(dt!.toISOString());
  });
});
