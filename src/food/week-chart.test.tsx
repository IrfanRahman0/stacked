import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { WeekChart } from "./week-chart";

const week = [2080, 2310, 0, 0, 0, 0, 0].map((calories, i) => ({
  date: `2026-12-${21 + i}`,
  calories,
}));

test("the week shows seven days, marks the day shown, and the goal line", () => {
  const html = renderToStaticMarkup(
    <WeekChart week={week} date="2026-12-22" goal={2200} />,
  );
  expect(html.match(/<li/g)).toHaveLength(7);
  expect(html).toMatch(/<li aria-current="date">.*?Tue.*?2,310/);
  expect(html).toContain("your goal of 2,200");
  expect(html).toContain("Nothing logged");
});

test("a week with nothing logged says what is needed", () => {
  const empty = week.map((day) => ({ ...day, calories: 0 }));
  const html = renderToStaticMarkup(
    <WeekChart week={empty} date="2026-12-22" goal={2200} />,
  );
  expect(html).toContain("Add a food");
  expect(html).not.toContain("<li");
});
