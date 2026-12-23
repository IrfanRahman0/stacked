import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import Home from "./page";

// Tested on their own; they need a real request to know who is asking.
vi.mock("@/auth/account-bar", () => ({ AccountBar: () => null }));
vi.mock("@/weights/weight-list", () => ({ WeightList: () => null }));

test("home page shows the app name", () => {
  expect(renderToStaticMarkup(
    <Home params={Promise.resolve({})} searchParams={Promise.resolve({})} />,
  )).toContain("<h1>Calorie Tracker</h1>");
});
