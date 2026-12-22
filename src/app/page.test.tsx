import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Home from "./page";

test("home page shows the app name", () => {
  expect(renderToStaticMarkup(<Home />)).toContain("<h1>Calorie Tracker</h1>");
});
