export const lessMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts the number that starts this element's text up (or down) to its value. */
export function countUp(element: Element, from = 0) {
  // Only the text inside React's own text node changes, so React can still update it.
  const node = element.firstChild;
  const text = node?.nodeValue ?? "";
  const number = text.match(/^[\d,]+(\.\d+)?/)?.[0];
  if (!node || !number || element.hasAttribute("data-counting")) return;
  element.setAttribute("data-counting", "");
  const to = Number(number.replaceAll(",", ""));
  const digits = number.split(".")[1]?.length ?? 0;
  const start = performance.now();
  let written = text;

  function step(now: number) {
    // The real number changed meanwhile: leave the new one alone.
    if (node!.nodeValue !== written) return finish();
    const done = Math.min(1, Math.max(0, now - start) / 800);
    const value = to + (from - to) * (1 - done) ** 3;
    written =
      done === 1
        ? text
        : value.toLocaleString("en-US", {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
          }) + text.slice(number!.length);
    node!.nodeValue = written;
    if (done < 1) requestAnimationFrame(step);
    else finish();
  }
  const finish = () => element.removeAttribute("data-counting");
  step(start);
}
