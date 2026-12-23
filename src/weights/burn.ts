import { shiftDate } from "@/dates";
import type { Weight } from "./weights";

const caloriesInAPound = 3500; // the usual rule of thumb for body weight
const dayNumber = (date: string) => Date.parse(date) / 864e5;

/**
 * Calories burned a day over the last four weeks: what was eaten, plus what the
 * change in weight adds or takes away. Null until there is enough to go on.
 */
export function estimateBurn(
  weights: Weight[],
  days: { date: string; calories: number; meal: string | null }[],
) {
  const start = shiftDate(days[days.length - 1].date, -27);
  const recent = weights.filter(({ date }) => date >= start);
  const logged = days.filter(({ date, meal }) => date >= start && meal);
  const soFar = {
    calories: null,
    unlikely: false,
    weights: recent.length,
    days: logged.length,
  };
  if (recent.length < 4) return soFar;

  const first = recent[0].date;
  const last = recent[recent.length - 1].date;
  const span = dayNumber(last) - dayNumber(first);
  // The day of the last weight isn't finished, and came after that weight.
  const eaten = logged.filter(({ date }) => date >= first && date < last);
  if (span < 20 || eaten.length < span * 0.8) return soFar;

  // The line that fits all the weights best, so one odd morning matters less
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const day = mean(recent.map(({ date }) => dayNumber(date)));
  const pounds = mean(recent.map((weight) => weight.pounds));
  const slope =
    mean(recent.map((w) => (dayNumber(w.date) - day) * (w.pounds - pounds))) /
    mean(recent.map((w) => (dayNumber(w.date) - day) ** 2));

  const burn =
    mean(eaten.map(({ calories }) => calories)) - slope * caloriesInAPound;
  if (burn < 1000 || burn > 6000) return { ...soFar, unlikely: true };
  return { ...soFar, calories: Math.round(burn / 50) * 50 };
}
