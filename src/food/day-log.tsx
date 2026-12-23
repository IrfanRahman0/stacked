import Link from "next/link";
import { getCurrentUser } from "@/auth/current-user";
import { shiftDate } from "@/dates";
import { getDb } from "@/db/client";
import { listEntries, meals, total } from "./entries";
import { EntryRow } from "./entry-row";
import { FocusDay } from "./focus-day";

export async function DayLog({ date }: { date: string }) {
  const user = await getCurrentUser();
  const entries = user ? await listEntries(await getDb(), user.id, date) : [];
  const { calories, protein, carbs, fat } = total(entries);

  return (
    <section>
      <h2 id="day" tabIndex={-1}>
        {new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
          dateStyle: "full",
          timeZone: "UTC",
        })}
      </h2>
      <FocusDay />
      <nav aria-label="Day">
        <Link href={`/?date=${shiftDate(date, -1)}`}>Previous day</Link>{" "}
        <Link href="/">Today</Link>{" "}
        <Link href={`/?date=${shiftDate(date, 1)}`}>Next day</Link>
      </nav>
      <p role="status">
        <strong>{Math.round(calories)} calories</strong> {protein.toFixed(1)} g
        protein {carbs.toFixed(1)} g carbs {fat.toFixed(1)} g fat
      </p>
      {entries.length === 0 && <p>Nothing logged yet.</p>}
      {meals.map((meal) => (
        <section key={meal}>
          <h3 className="capitalize">{meal}</h3>
          <Link
            href={`/add?date=${date}&meal=${meal}`}
            aria-label={`Add food to ${meal}`}
          >
            Add food
          </Link>
          <ul>
            {entries
              .filter((entry) => entry.meal === meal)
              .map((entry) => (
                <EntryRow key={entry.id} entry={entry} />
              ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
