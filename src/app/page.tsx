import { Suspense } from "react";
import { AccountBar } from "@/auth/account-bar";
import { WeightForm } from "@/weights/weight-form";
import { WeightList } from "@/weights/weight-list";

export default function Home() {
  return (
    <main>
      <h1>Calorie Tracker</h1>
      <Suspense>
        <AccountBar />
      </Suspense>
      <WeightForm />
      <Suspense fallback={<p>Loading…</p>}>
        <WeightList />
      </Suspense>
    </main>
  );
}
