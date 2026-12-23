import { leastCalories } from "@/goals/goals";

const whole = (value: number) => value.toLocaleString("en-US");

/**
 * After a high day, how the week can still add up. Null while there is nothing
 * to make up. A day not logged counts as on goal, not as a day without food.
 */
export function weekAdvice(
  week: { date: string; calories: number }[],
  date: string,
  goal: number,
) {
  const over = Math.round(
    week
      .filter(({ calories }) => calories > 0)
      .map((day) =>
        // The day shown isn't finished, so it can only be over.
        day.date === date
          ? Math.max(0, day.calories - goal)
          : day.calories - goal,
      )
      .reduce((sum, extra) => sum + extra, 0),
  );
  if (over <= 0) return null;

  const daysLeft = week.filter(
    (day) => day.date > date && day.calories === 0,
  ).length;
  if (daysLeft === 0) return `This week is ${whole(over)} over your goal.`;

  const start = `You’re ${whole(over)} over so far.`;
  const average = Math.floor((goal - over / daysLeft) / 10) * 10;
  if (average < leastCalories)
    return `${start} Making that up would take less than ${whole(leastCalories)} a day, so just go back to your goal. A new week starts Monday.`;

  const today = week.find((day) => day.date === date)?.calories ?? 0;
  const plan =
    daysLeft === 1
      ? `eat ${whole(average)} on Sunday`
      : `average ${whole(average)} a day through Sunday`;
  const missed = week.some((day) => day.date < date && day.calories === 0);
  return [
    start,
    today < goal
      ? `Finish today on goal, then ${plan},`
      : `${plan[0].toUpperCase()}${plan.slice(1)},`,
    "and your week still adds up.",
    ...(missed ? ["Days you didn’t log count as on goal."] : []),
  ].join(" ");
}
