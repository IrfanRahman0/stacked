import { getCurrentUser } from "@/auth/current-user";
import { formatDate } from "@/dates";
import { getDb } from "@/db/client";
import { getGoals } from "@/goals/goals";
import { WeightChart } from "./weight-chart";
import { WeightForm } from "./weight-form";
import { listWeights, type Weight } from "./weights";

export async function WeightSection({ date }: { date: string }) {
  const user = await getCurrentUser();
  let weights: Weight[] = [];
  let goal: number | null = null;
  if (user) {
    const db = await getDb();
    weights = await listWeights(db, user.id, date);
    goal = (await getGoals(db, user.id, date))?.pounds ?? null;
  }

  return (
    <section data-colors="weight">
      <h2 data-move="lift">Weight</h2>
      {weights.length === 0 ? (
        <p className="note">No weights yet. Save one to start your line.</p>
      ) : (
        <>
          {/* A newly saved weight starts the chart at the latest day again. */}
          <WeightChart
            key={`${weights.at(-1)?.date} ${weights.at(-1)?.pounds}`}
            weights={weights}
            goal={goal}
          />
          <details>
            <summary>All weights from the last 90 days</summary>
            <ul>
              {weights.map(({ date, pounds }) => (
                <li key={date}>
                  {formatDate(date)}: {pounds} lb
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
      <WeightForm />
    </section>
  );
}
