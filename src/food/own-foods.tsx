import { getCurrentUser } from "@/auth/current-user";
import { getDb } from "@/db/client";
import { AddFoodForm } from "./add-food-form";
import { listCustomFoods } from "./custom-foods";
import type { Meal } from "./entries";
import { OwnFoodForm } from "./own-food-form";

/** The user's own foods, and the form to add another. */
export async function OwnFoods(props: {
  query: string;
  date: string;
  meal: Meal;
}) {
  const { query, date, meal } = props;
  const user = await getCurrentUser();
  const foods = user
    ? await listCustomFoods(await getDb(), user.id, query)
    : [];

  return (
    <div id="own-foods" role="group" aria-label="Your foods" tabIndex={-1}>
      {foods.length > 0 && (
        <>
          <h2>Your foods</h2>
          <ul className="results">
            {foods.map((food) => {
              const { id, name, serving, ...nutrition } = food;
              const servings = [{ label: serving, nutrition }];
              return (
                <AddFoodForm
                  key={id}
                  food={{ id, name, brand: null, servings }}
                  date={date}
                  meal={meal}
                >
                  <details>
                    <summary className="button" aria-label={`Edit ${name}`}>
                      Edit
                    </summary>
                    <OwnFoodForm food={food} date={date} meal={meal} />
                  </details>
                </AddFoodForm>
              );
            })}
          </ul>
        </>
      )}
      <details>
        <summary className="button">Add your own food</summary>
        <OwnFoodForm key={query} query={query} date={date} meal={meal} />
      </details>
    </div>
  );
}
