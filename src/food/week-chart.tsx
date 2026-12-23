import { formatDate } from "@/dates";
import { weekAdvice } from "./week-advice";

export function WeekChart(props: {
  week: { date: string; calories: number }[];
  date: string;
  goal: number;
}) {
  const { week, date, goal } = props;
  if (week.every(({ calories }) => calories === 0))
    return <p>Add a food to see your week, day by day.</p>;
  const top = Math.max(goal, ...week.map(({ calories }) => calories)) * 1.1;
  const advice = weekAdvice(week, date, goal);
  const goalText = goal.toLocaleString("en-US");

  return (
    <>
      <ul className="week" data-move="rise">
        {week.map((day, index) => (
          <li
            key={day.date}
            aria-current={day.date === date ? "date" : undefined}
          >
            <span>
              {formatDate(day.date, { weekday: "short" })}
              {day.calories === 0 && (
                <span className="sr-only">: Nothing logged</span>
              )}
            </span>
            {day.calories > 0 && (
              <b
                data-count
                style={{
                  height: `${(day.calories / top) * 100}%`,
                  animationDelay: `${index * 90}ms`,
                }}
              >
                {Math.round(day.calories).toLocaleString("en-US")}
              </b>
            )}
          </li>
        ))}
        <i
          className="goal-line"
          style={{ bottom: `calc(2rem + (100% - 2rem) * ${goal / top})` }}
        />
      </ul>
      {advice && (
        <p className="lede advice" data-move="arrive">
          {advice}
        </p>
      )}
      <p className="note" data-move="arrive">
        Dashed line: your goal of {goalText}.
      </p>
    </>
  );
}
