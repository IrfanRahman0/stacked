import { getCurrentUser } from "@/auth/current-user";
import { formatDate } from "@/dates";
import { getDb } from "@/db/client";
import { estimateBurn } from "@/weights/burn";
import { listWeights } from "@/weights/weights";
import { meals } from "./entries";
import { getHistory } from "./history";

const shapes = [
  "M50 0a50 50 0 1 0 0 100a50 50 0 1 0 0-100Z",
  "M0 100V50a50 50 0 0 1 100 0V100Z",
  "M0 100A100 100 0 0 1 100 0A100 100 0 0 1 0 100Z",
  "M50 0L100 50L50 100L0 50Z",
  "M0 0H100V100H0Z",
  "M0 100L100 0V100Z",
  "M0 0H50A50 50 0 0 0 100 50V100H0Z",
];
/** Looks random, but a day always keeps its shape. */
const shapeOf = (date: string) =>
  shapes[Math.floor(Math.abs(Math.sin(Date.parse(date) / 864e5)) * 4375) % 7];

const whole = (value: number) => Math.round(value).toLocaleString("en-US");

export async function HistorySections({ date }: { date: string }) {
  const user = await getCurrentUser();
  const db = await getDb();
  const [history, weights] = user
    ? await Promise.all([
        getHistory(db, user.id, date),
        listWeights(db, user.id, date),
      ])
    : [null, []];
  if (!history?.months.length)
    return (
      <section data-colors="weight">
        <h2 data-move="lift">Your last 84 days</h2>
        <p>Add a food to start your history.</p>
      </section>
    );

  const { days, months, mostEaten, streak } = history;
  const logged = days.filter(({ meal }) => meal).length;
  const burn = estimateBurn(weights, days);
  const top = Math.max(1, ...months.map(({ calories }) => calories));

  return (
    <>
      <section data-colors="weight">
        <h2 data-move="lift">Your last 84 days</h2>
        <p className="lede">
          One shape for each day, oldest first. The color shows which meal you
          ate the most at. An empty square is a day you didn’t log.
        </p>
        <p className="macros">
          {meals.map((meal) => (
            <span key={meal} className="capitalize">
              <i className="dot" style={{ background: `var(--${meal})` }} />
              {meal}
            </span>
          ))}
        </p>
        <div
          className="days"
          role="img"
          aria-label={`Logged ${logged} of the 84 days`}
          data-move="spin"
        >
          {days.map(({ date, calories, meal }, index) => {
            const style = { animationDelay: `${index * 12}ms` };
            return meal ? (
              <svg
                key={date}
                viewBox="0 0 100 100"
                style={{ ...style, fill: `var(--${meal})` }}
              >
                <title>{`${formatDate(date)}: ${whole(calories)} calories`}</title>
                <path d={shapeOf(date)} />
              </svg>
            ) : (
              <i key={date} className="none" style={style} />
            );
          })}
        </div>
        <p className="macros facts">
          <span>
            Logged <b>{logged} of 84 days</b>
          </span>
          <span>
            Streak{" "}
            <b>
              {streak} {streak === 1 ? "day" : "days"}
            </b>
          </span>
        </p>
        {mostEaten.length > 0 && (
          <>
            <h3>Most eaten</h3>
            <ol className="ranking">
              {mostEaten.map(({ name, times }) => (
                <li key={name} data-move="side">
                  {name}{" "}
                  <b>
                    {times} {times === 1 ? "time" : "times"}
                  </b>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section data-colors="weight">
        <h2 data-move="lift">Month by month</h2>
        <ul className="months">
          {months.map(({ month, calories }) => (
            <li key={month}>
              {formatDate(month, { month: "long" })}{" "}
              <div className="bar" data-move="wipe">
                <i
                  style={{
                    width: `${(calories / top) * 100}%`,
                    background: "var(--fill)",
                  }}
                />
              </div>
              <b>{whole(calories)}</b>
            </li>
          ))}
        </ul>
        <p className="note">
          Average calories a day, counting only the days you logged.
        </p>
        <h3>What you really burn</h3>
        {burn.calories ? (
          <p className="lede">
            You burn about{" "}
            <b>{burn.calories.toLocaleString("en-US")} calories a day</b>,
            worked out from what you logged and how your weight changed in the
            last four weeks. It’s an estimate, and gets steadier with more
            weights.
          </p>
        ) : burn.unlikely ? (
          <p className="lede">
            Your food and weights from the last four weeks don’t add up yet.
            Check for a mistyped weight or meals you didn’t log.
          </p>
        ) : (
          <p className="lede">
            This needs at least four weights spread over three weeks, and food
            logged on most of those days. So far: {burn.weights}{" "}
            {burn.weights === 1 ? "weight" : "weights"} and {burn.days}{" "}
            {burn.days === 1 ? "day" : "days"} of food.
          </p>
        )}
      </section>
    </>
  );
}
