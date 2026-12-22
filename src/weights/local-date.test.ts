import { expect, test } from "vitest";
import { localDate } from "./local-date";

test("uses the day on the person's own clock, even just before midnight", () => {
  expect(localDate(new Date(2026, 0, 5, 0, 0, 1))).toBe("2026-01-05");
  expect(localDate(new Date(2026, 0, 5, 23, 59, 59))).toBe("2026-01-05");
});
