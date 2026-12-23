import { Suspense } from "react";
import { isCalendarDate } from "@/dates";
import { DayLog } from "@/food/day-log";
import { HistorySections } from "@/food/history-sections";
import { OpenToday } from "@/food/open-today";
import { Motion } from "@/look/motion";
import { Tones } from "@/look/tones";
import { WeightSection } from "@/weights/weight-section";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <Suspense fallback={<p className="loading">Loading…</p>}>
        <Day searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Day({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { date } = await searchParams;
  if (!isCalendarDate(date)) return <OpenToday />;
  return (
    <>
      <DayLog date={date} />
      <WeightSection date={date} />
      <HistorySections date={date} />
      <Tones />
      <Motion />
    </>
  );
}
