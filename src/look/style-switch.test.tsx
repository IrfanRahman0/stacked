import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { StyleSwitch } from "./style-switch";

test("offers the four styles and marks the one in use", () => {
  const html = renderToStaticMarkup(<StyleSwitch />);
  for (const name of ["Black", "White", "Ember", "Midnight gold"])
    expect(html).toContain(name);
  expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
});
