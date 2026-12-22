import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import Home from "./page";

// Tested on its own; it needs a real request to know who is asking.
vi.mock("@/weights/weight-list", () => ({ WeightList: () => null }));

test("home page shows the app name", () => {
  expect(renderToStaticMarkup(<Home />)).toContain("<h1>Calorie Tracker</h1>");
});
