import { Suspense } from "react";
import { WeightForm } from "@/weights/weight-form";
import { WeightList } from "@/weights/weight-list";

export default function Home() {
  return (
    <main>
      <h1>Calorie Tracker</h1>
      <WeightForm />
      <Suspense fallback={<p>Loading…</p>}>
        <WeightList />
      </Suspense>
    </main>
  );
}
