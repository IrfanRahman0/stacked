import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { listWeights } from "./weights";

export async function WeightList() {
  const user = await getCurrentUser();
  const weights = user ? await listWeights(await getDb(), user.id) : [];
  if (weights.length === 0) return <p>No weights yet.</p>;
  return (
    <ul>
      {weights.map(({ date, pounds }) => (
        <li key={date}>
          <time dateTime={date}>{date}</time>: {pounds} lb
        </li>
      ))}
    </ul>
  );
}
