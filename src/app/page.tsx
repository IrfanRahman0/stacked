import { Suspense } from "react";
import { AccountBar } from "@/auth/account-bar";
import { isCalendarDate } from "@/dates";
import { DayLog } from "@/food/day-log";
import { OpenToday } from "@/food/open-today";
import { WeightForm } from "@/weights/weight-form";
import { WeightList } from "@/weights/weight-list";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <h1>Calorie Tracker</h1>
      <Suspense>
        <AccountBar />
      </Suspense>
      <Suspense fallback={<p>Loading…</p>}>
        <Day searchParams={searchParams} />
      </Suspense>
      <WeightForm />
      <Suspense fallback={<p>Loading…</p>}>
        <WeightList />
      </Suspense>
    </main>
  );
}

async function Day({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { date } = await searchParams;
  return isCalendarDate(date) ? <DayLog date={date} /> : <OpenToday />;
}
