import { cookies } from "next/headers";
import Link from "next/link";
import { getCurrentUser } from "@/auth/current-user";
import { formatDate, shiftDate } from "@/dates";
import { getDb } from "@/db/client";
import { getGoals, startingGoals } from "@/goals/goals";
import { GoalsFirst } from "@/goals/goals-first";
import { GoalsForm } from "@/goals/goals-form";
import { WaterBar } from "@/water/water-bar";
import { getWater } from "@/water/water";
import { AddRing } from "./add-ring";
import { type CustomFood, listCustomFoods } from "./custom-foods";
import {
  type Entry,
  listEntries,
  listRecentFoods,
  listWeek,
  meals,
  total,
} from "./entries";
import { EntryRow } from "./entry-row";
import { FitsList } from "./fits-list";
import { FocusDay } from "./focus-day";
import { LogAgain } from "./log-again";
import { MealIcon } from "./meal-icon";
import { FoodMotion } from "./pictures/food-motion";
import { FoodPicker } from "./pictures/food-picker";
import { FoodPicture, isPicture, pictures } from "./pictures/food-picture";
import { SaveMeal } from "./save-meal";
import { SharePie } from "./share-pie";
import { WeekChart } from "./week-chart";
import { whatFits } from "./what-fits";

const whole = (value: number) => Math.round(value).toLocaleString("en-US");
const share = (part: number, all: number) =>
  `${Math.min(100, (part / all) * 100)}%`;

async function loadDay(date: string) {
  const user = await getCurrentUser();
  if (!user)
    return {
      entries: [],
      goals: startingGoals,
      saved: false,
      week: [] as { date: string; calories: number }[],
      water: 0,
      usual: [] as CustomFood[],
    };
  const db = await getDb();
  const [entries, goals, week, water, own, recent] = await Promise.all([
    listEntries(db, user.id, date),
    getGoals(db, user.id, date),
    listWeek(db, user.id, date),
    getWater(db, user.id, date),
    listCustomFoods(db, user.id),
    listRecentFoods(db, user.id, 100),
  ]);
  return {
    entries,
    goals: goals ?? startingGoals,
    saved: goals !== null,
    week,
    water,
    usual: [
      ...own,
      ...recent.map((food) => ({
        ...food,
        id: JSON.stringify([food.name, food.serving]),
      })),
    ],
  };
}

export async function DayLog({ date }: { date: string }) {
  const { entries, goals, saved, week, water, usual } = await loadDay(date);
  const user = await getCurrentUser();
  const loggedIn = Boolean(user && !user.isGuest);
  const { calories, protein, carbs, fat } = total(entries);
  const picked = (await cookies()).get("food")?.value;
  const picture = isPicture(picked) ? picked : "burger";
  const goal = goals.calories;
  const weekGoal = goal * 7;
  const left = Math.round(goal - calories);
  const fits = whatFits(usual, left);
  const inMeal = (meal: string) =>
    entries.filter((entry) => entry.meal === meal);
  const weekCalories = week.reduce((sum, day) => sum + day.calories, 0);
  const weekLeft = Math.round(weekGoal - weekCalories);

  return (
    <>
      <section className="front" data-colors="front">
        <div className="front-head">
          <div>
            <h1 id="day" tabIndex={-1}>
              {whole(Math.abs(left))} calories {left < 0 ? "over" : "left"}
            </h1>
            <nav aria-label="Day">
              <strong>{formatDate(date)}</strong>
              <Link href={`/?date=${shiftDate(date, -1)}`}>Previous day</Link>
              <Link href="/">Today</Link>
              <Link href={`/?date=${shiftDate(date, 1)}`}>Next day</Link>
            </nav>
          </div>
          <p>
            {pictures[picture].explain} as you eat, out of {whole(goal)}{" "}
            calories.
          </p>
        </div>
        <FocusDay key={`focus ${date}`} />
        {!saved && <GoalsFirst date={date} goals={goals} loggedIn={loggedIn} />}

        <FoodMotion key={date} picture={picture} left={left}>
          <div>
            <b className="big" data-left>
              {whole(Math.abs(left))}
            </b>
            <p>
              {left < 0 ? "over" : "left of"} {whole(goal)}
            </p>
            <FoodPicker current={picture} entries={entries} goal={goal} />
          </div>
          <FoodPicture name={picture} entries={entries} goal={goal} />
          <AddRing date={date} />
        </FoodMotion>

        <div className="meters">
          <div role="status">
            <div className="meter-top">
              <h2>Day</h2>
              <span>
                {whole(calories)} of {whole(goal)}
              </span>
            </div>
            <div className="bar" data-move="wipe">
              {meals.map((meal) => {
                const eaten = caloriesIn(entries, meal);
                return (
                  eaten > 0 && (
                    <i
                      key={meal}
                      style={{
                        width: share(eaten, Math.max(goal, calories)),
                        background: `var(--${meal})`,
                      }}
                    />
                  )
                );
              })}
            </div>
            <p className="under-bar macros">
              <Macro color="protein" name="Protein" grams={protein} />
              <Macro color="carbs" name="Carbs" grams={carbs} />
              <Macro color="fat" name="Fat" grams={fat} />
            </p>
          </div>
          <div>
            <div className="meter-top">
              <h2>Week</h2>
              <span>
                {whole(weekCalories)} of {whole(weekGoal)}
              </span>
            </div>
            <div className="bar" data-move="wipe">
              <i
                style={{
                  width: share(weekCalories, weekGoal),
                  background: "var(--fill)",
                }}
              />
            </div>
            <p className="under-bar">
              {whole(Math.abs(weekLeft))}{" "}
              {weekLeft < 0 ? "over" : "left through Sunday"}
            </p>
          </div>
          <div>
            <WaterBar date={date} ml={water} goal={goals.waterMl} />
          </div>
        </div>
      </section>

      <section data-colors="front">
        <h2 data-move="lift">Meals</h2>
        <div className="meals">
          {entries.length === 0 && <p>Nothing logged yet.</p>}
          {meals.map((meal) => (
            <div
              key={meal}
              className="meal"
              data-move="roll"
              style={{ color: `var(--${meal})` }}
            >
              <MealIcon meal={meal} />
              <div>
                <h3>
                  {meal}
                  <span data-count>{whole(caloriesIn(entries, meal))}</span>
                </h3>
                <ul>
                  {inMeal(meal).map((entry) => (
                    <EntryRow key={entry.id} entry={entry} />
                  ))}
                </ul>
                <div className="buttons">
                  <Link
                    className="button"
                    href={`/add?date=${date}&meal=${meal}`}
                  >
                    Add food to {meal}
                  </Link>
                  {inMeal(meal).length > 0 && (
                    <LogAgain key={date} date={date} meal={meal} />
                  )}
                  {inMeal(meal).length > 1 && (
                    <SaveMeal
                      // Starts over when the foods it would save change.
                      key={inMeal(meal)
                        .map(({ id, quantity }) => id + quantity)
                        .join()}
                      date={date}
                      meal={meal}
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
          {entries.length > 0 && (
            <div>
              <LogAgain key={date} date={date} />
            </div>
          )}
        </div>
      </section>

      <section data-colors="share">
        <h2 data-move="lift">What still fits</h2>
        <p className="lede">
          {left <= 0
            ? "You’ve reached your goal for this day."
            : usual.length === 0
              ? "Log or save some foods first, and the ones that fit will show here."
              : fits.length === 0
                ? `None of your usual foods fit in ${whole(left)} calories.`
                : `Foods you already eat that fit in the ${whole(left)} calories left.`}
        </p>
        {fits.length > 0 && <FitsList foods={fits} date={date} meals={meals} />}
      </section>

      <section data-colors="share">
        <h2 data-move="lift">Where it came from</h2>
        <SharePie {...total(entries)} />
      </section>

      <section data-colors="week">
        <h2 data-move="lift">Goals</h2>
        <GoalsForm key={date} date={date} goals={goals} saved={saved} />
      </section>

      <section data-colors="week">
        <h2 data-move="lift">Your week</h2>
        <WeekChart week={week} date={date} goal={goal} />
      </section>
    </>
  );
}

const caloriesIn = (entries: Entry[], meal: string) =>
  total(entries.filter((entry) => entry.meal === meal)).calories;

const Macro = (props: { color: string; name: string; grams: number }) => (
  <span>
    <i className="dot" style={{ background: `var(--${props.color})` }} />
    {props.name} <b>{whole(props.grams)} g</b>
  </span>
);
