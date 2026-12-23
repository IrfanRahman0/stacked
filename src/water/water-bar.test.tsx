import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { WaterBar } from "./water-bar";

vi.mock("./actions", () => ({ addWaterAction: vi.fn() }));
const show = (ml: number) =>
  renderToStaticMarkup(<WaterBar date="2026-12-22" ml={ml} goal={2000} />);

test("water reads in liters, then in glasses", () => {
  const html = show(1250);
  expect(html).toContain("1.25 of 2 liters");
  expect(html).toContain("5 of 8 glasses, 250 ml each");
  expect(html).toContain("width:62.5%");
  expect(show(9000)).toContain("width:100%");
});

test("Undo is off when there is no water", () => {
  expect(show(0)).toContain("disabled");
  expect(show(250)).not.toContain("disabled");
});
