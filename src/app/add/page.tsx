import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { isCalendarDate } from "@/dates";
import { isMeal } from "@/food/entries";
import { MealResults } from "@/food/meal-results";
import { parseMealText } from "@/food/meal-text";
import { OwnFoods } from "@/food/own-foods";
import { RecentFoods } from "@/food/recent-foods";
import { SearchResults } from "@/food/search-results";

export const metadata: Metadata = { title: "Add food | Stacked" };

export default function AddPage({ searchParams }: PageProps<"/add">) {
  return (
    <main className="plain">
      <Suspense fallback={<p>Loading…</p>}>
        <AddFood searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AddFood({
  searchParams,
}: Pick<PageProps<"/add">, "searchParams">) {
  const { date, meal, q } = await searchParams;
  if (!isCalendarDate(date) || !isMeal(meal)) redirect("/");
  const query = typeof q === "string" ? q.trim() : "";
  const parts = parseMealText(query);

  return (
    <>
      <h1>Add to {meal}</h1>
      <p>
        <Link className="button" href={`/?date=${date}`}>
          Back to the day
        </Link>
      </p>
      <Form action="/add" className="search">
        <input type="hidden" name="date" value={date} />
        <input type="hidden" name="meal" value={meal} />
        <label htmlFor="q">Search for a food</label>{" "}
        <input
          id="q"
          name="q"
          type="search"
          maxLength={100}
          required
          autoFocus
          aria-describedby="hint"
          defaultValue={query}
          key={query}
        />{" "}
        <button className="button">Search</button>
        <p id="hint">
          Or type a whole meal, with an amount before each food: 2 eggs and a
          banana.
        </p>
      </Form>
      <Suspense>
        {!query && <RecentFoods date={date} meal={meal} />}
        {!parts && <OwnFoods query={query} date={date} meal={meal} />}
      </Suspense>
      {query && (
        <Suspense key={query} fallback={<p role="status">Searching…</p>}>
          {parts ? (
            <MealResults parts={parts} date={date} meal={meal} />
          ) : (
            <SearchResults query={query} date={date} meal={meal} />
          )}
        </Suspense>
      )}
    </>
  );
}
