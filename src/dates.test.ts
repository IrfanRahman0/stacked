import { expect, test } from "vitest";
import { localDate, mondayOf, shiftDate } from "./dates";

test("uses the day on the person's own clock, even just before midnight", () => {
  expect(localDate(new Date(2026, 0, 5, 0, 0, 1))).toBe("2026-01-05");
  expect(localDate(new Date(2026, 0, 5, 23, 59, 59))).toBe("2026-01-05");
});

test("steps to the day before and after, across months and leap days", () => {
  expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
  expect(shiftDate("2028-03-01", -1)).toBe("2028-02-29");
});

test("the week starts on Monday, also from a Sunday and across a year", () => {
  expect(mondayOf("2026-12-21")).toBe("2026-12-21");
  expect(mondayOf("2026-12-27")).toBe("2026-12-21");
  expect(mondayOf("2027-01-01")).toBe("2026-12-28");
});
