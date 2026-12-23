import type { Nutrition } from "./usda";

/** Rounds to whole percents that still add up to 100. */
function percents(values: number[]) {
  const all = values.reduce((sum, value) => sum + value, 0);
  const exact = values.map((value) => (value / all) * 100);
  const missing =
    100 - exact.reduce((sum, value) => sum + Math.floor(value), 0);
  const unluckiest = exact
    .map((value, index) => ({ index, lost: value % 1 }))
    .sort((a, b) => b.lost - a.lost)
    .slice(0, missing)
    .map(({ index }) => index);
  return exact.map(
    (value, index) => Math.floor(value) + (unluckiest.includes(index) ? 1 : 0),
  );
}

/** A place on a circle; 0 is the top and 1 is all the way round. */
const place = (turn: number, radius: number) =>
  [Math.sin, (angle: number) => -Math.cos(angle)]
    .map((part) => (100 + radius * part(turn * 2 * Math.PI)).toFixed(2))
    .join(" ");

/** Which share of the day's calories came from protein, carbs and fat. */
export function SharePie({ calories, protein, carbs, fat }: Nutrition) {
  const kinds = [
    { id: "protein", name: "Protein", grams: protein, calories: protein * 4 },
    { id: "carbs", name: "Carbs", grams: carbs, calories: carbs * 4 },
    { id: "fat", name: "Fat", grams: fat, calories: fat * 9 },
  ];
  const all = kinds.reduce((sum, kind) => sum + kind.calories, 0);
  if (all === 0)
    return calories > 0 ? (
      <p>The foods you added list no protein, carbs or fat.</p>
    ) : (
      <p>Add a food to see what your calories are made of.</p>
    );

  const rounded = percents(kinds.map((kind) => kind.calories));
  let turned = 0;
  const slices = kinds.map((kind, index) => {
    const start = turned;
    turned += kind.calories / all;
    return { ...kind, percent: rounded[index], start, end: turned };
  });

  return (
    <div className="pie">
      <svg viewBox="0 0 200 200" aria-hidden="true" data-move="sweep">
        {slices.map(({ id, calories, percent, start, end }) => {
          if (calories === 0) return null;
          const look = { fill: `var(--${id})`, stroke: "var(--page)" };
          const [x, y] = place(
            calories === all ? 0 : (start + end) / 2,
            calories === all ? 0 : 60,
          ).split(" ");
          return (
            <g key={id}>
              {calories === all ? (
                <circle cx="100" cy="100" r="98" {...look} />
              ) : (
                <path
                  d={`M100 100L${place(start, 98)}A98 98 0 ${end - start > 0.5 ? 1 : 0} 1 ${place(end, 98)}Z`}
                  {...look}
                />
              )}
              {percent >= 6 && (
                <text
                  x={x}
                  y={y}
                  fill={id === "protein" ? "var(--on-protein)" : "#161616"}
                >
                  {percent}%
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <ul>
        {slices.map(({ id, name, grams, percent }) => (
          <li key={id} data-move="side">
            <i className="dot" style={{ background: `var(--${id})` }} />
            <span>{name}</span>
            <b data-count>{`${percent}%`}</b>
            <small>{Math.round(grams).toLocaleString("en-US")} g</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
