import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { startingGoals } from "./goals";
import { GoalsForm } from "./goals-form";

vi.mock("./actions", () => ({ saveGoalsAction: vi.fn() }));

test("shows the goals in words people use", () => {
  const html = renderToStaticMarkup(
    <GoalsForm
      date="2026-12-22"
      goals={{ calories: 2200, waterMl: 2250, pounds: 172.5 }}
      saved
    />,
  );
  expect(html).toContain("2,200");
  expect(html).toContain("2.25 liters, 9 glasses");
  expect(html).toContain('value="172.5"');
  expect(html).not.toContain("Starting goals");
});

test("says when the goals are only a starting point", () => {
  const html = renderToStaticMarkup(
    <GoalsForm date="2026-12-22" goals={startingGoals} saved={false} />,
  );
  expect(html).toContain("Starting goals. Change them to yours.");
});
