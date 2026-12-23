import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { AddFoodForm } from "./add-food-form";
import { listRecentFoods, type Meal } from "./entries";

/** The last foods the user logged, to add again without searching. */
export async function RecentFoods(props: { date: string; meal: Meal }) {
  const user = await getCurrentUser();
  const foods = user ? await listRecentFoods(await getDb(), user.id) : [];
  if (foods.length === 0) return null;
  return (
    <>
      <h2>Recent</h2>
      <ul className="results">
        {foods.map(({ name, serving, ...nutrition }) => {
          const id = JSON.stringify([name, serving]);
          const servings = [{ label: serving, nutrition }];
          return (
            <AddFoodForm
              key={id}
              food={{ id, name, brand: null, servings }}
              {...props}
            />
          );
        })}
      </ul>
    </>
  );
}
