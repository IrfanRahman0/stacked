import type { Day } from "./frame";
import { Burger, Cake, Pancakes, Parfait } from "./layered";
import { Boba, Corn, IceCream, Pizza, Salad, Sushi } from "./pieces";

/** `explain` says what the ingredients mean. */
export const pictures = {
  burger: {
    label: "Burger",
    explain:
      "Protein stacks up as patties, fat as cheese and the rest as salad",
    Draw: Burger,
  },
  pizza: {
    label: "Pizza",
    explain:
      "Protein adds a pepperoni slice, fat a mozzarella slice and the rest a veggie slice",
    Draw: Pizza,
  },
  icecream: {
    label: "Ice cream",
    explain:
      "Protein scoops chocolate, fat scoops vanilla and the rest scoops strawberry",
    Draw: IceCream,
  },
  sushi: {
    label: "Sushi",
    explain:
      "Protein adds salmon, fat adds an egg roll and the rest adds a cucumber roll",
    Draw: Sushi,
  },
  corn: {
    label: "Corn",
    explain:
      "Protein adds dark kernels, fat adds white ones and the rest adds yellow ones",
    Draw: Corn,
  },
  boba: {
    label: "Boba tea",
    explain:
      "The tea rises, with brown pearls for protein, yellow for fat and purple for the rest,",
    Draw: Boba,
  },
  salad: {
    label: "Salad",
    explain:
      "Protein tosses in chicken, fat adds cheese and the rest adds vegetables",
    Draw: Salad,
  },
  parfait: {
    label: "Parfait",
    explain: "Protein goes in as yogurt, fat as granola and the rest as fruit",
    Draw: Parfait,
  },
  cake: {
    label: "Cake",
    explain:
      "Protein stacks up as chocolate, fat as cream and the rest as sponge and jam",
    Draw: Cake,
  },
  pancakes: {
    label: "Pancakes",
    explain:
      "Protein stacks chocolate pancakes, fat buttery ones and the rest blueberry ones",
    Draw: Pancakes,
  },
};
export type PictureName = keyof typeof pictures;

export const isPicture = (value: unknown): value is PictureName =>
  typeof value === "string" && Object.hasOwn(pictures, value);

export function FoodPicture({ name, ...day }: Day & { name: PictureName }) {
  const { Draw } = pictures[name];
  return <Draw {...day} />;
}
