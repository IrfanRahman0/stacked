import type { CustomFood } from "./custom-foods";

/** What the amount starts at. Nobody eats 1 g of rice. */
export const usualQuantity = (serving: string) =>
  serving === "g" || serving === "ml" ? 100 : 1;

/** The biggest foods that fit in the calories left. */
export const whatFits = (foods: CustomFood[], left: number) =>
  foods
    .map((food) => ({
      food,
      size: food.calories * usualQuantity(food.serving),
    }))
    .filter(({ size }) => size > 0 && size <= left)
    .sort((a, b) => b.size - a.size)
    .slice(0, 5)
    .map(({ food }) => food);
