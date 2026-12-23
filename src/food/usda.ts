export type Nutrition = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};
/** `nutrition` is for one of this serving: one banana, one cup, one gram. */
export type Serving = { label: string; nutrition: Nutrition };
export type Food = {
  id: number | string; // USDA's number, or our own id for a saved food
  name: string;
  brand: string | null;
  servings: Serving[];
};
export type SearchResult = { ok: true; foods: Food[] } | { ok: false };

/** The parts of USDA's answer we use. */
type UsdaFood = {
  fdcId: number;
  description: string;
  brandName?: string;
  brandOwner?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  householdServingFullText?: string;
  foodMeasures?: {
    disseminationText: string;
    gramWeight: number;
    rank: number;
  }[];
  foodNutrients: { nutrientId: number; value: number }[];
};

export async function searchFoods(text: string): Promise<SearchResult> {
  const query = text.trim();
  if (!query || query.length > 100) return { ok: true, foods: [] };
  try {
    const [plain, packaged] = await Promise.all([
      askUsda(query, "Survey (FNDDS)", 200), // many, because we re-rank them
      askUsda(query, "Branded", 15),
    ]);
    return {
      ok: true,
      foods: [
        ...rank(plain, query).flatMap(toPlainFood).slice(0, 15),
        ...packaged.flatMap(toPackagedFood),
      ],
    };
  } catch (error) {
    console.error("USDA search failed:", (error as Error).message);
    return { ok: false };
  }
}

async function askUsda(query: string, dataType: string, pageSize: number) {
  const key = process.env.USDA_API_KEY;
  if (!key) throw new Error("USDA_API_KEY is not set in .env.local");
  const base = process.env.USDA_API_URL || "https://api.nal.usda.gov/fdc/v1";
  const res = await fetch(`${base}/foods/search`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key },
    body: JSON.stringify({
      query,
      dataType: [dataType],
      pageSize,
      requireAllWords: true,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 400) return []; // text USDA can't search for, like a lone "
  if (!res.ok) throw new Error(`USDA answered ${res.status}`);
  return ((await res.json()) as { foods: UsdaFood[] }).foods;
}

/** USDA lists coconut milk before milk, so put the simplest match first. */
function rank(foods: UsdaFood[], query: string) {
  const wanted = simplify(query);
  const score = ({ description }: UsdaFood) => {
    const parts = description.split(",").map((part) => part.trim());
    const kind = simplify(parts[0]);
    const name = ` ${simplify(description)} `;
    const words = wanted.split(" ");
    const match =
      kind === wanted
        ? 0
        : // "white rice" is filed as "Rice, white"
          words.includes(kind) && words.every((w) => name.includes(` ${w} `))
          ? 1
          : name.startsWith(` ${wanted} `)
            ? 2
            : 3;
    const basic = parts.some((p) => ["NFS", "raw", "whole"].includes(p));
    return match * 2 + (basic ? 0 : 1);
  };
  return foods.toSorted(
    (a, b) =>
      score(a) - score(b) || a.description.length - b.description.length,
  );
}

/** Lowercase words with one ending, so "Berries" matches "berry". */
export const simplify = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [])
    .map((word) =>
      word.replace(/(?<=o|x|sh|ch)es$|(?<!s)s$/, "").replace(/(ie|y)$/, "i"),
    )
    .join(" ");

function toPlainFood(food: UsdaFood): Food[] {
  const per100 = nutritionPer100(food);
  if (!per100) return [];
  const servings = (food.foodMeasures ?? [])
    .filter(
      (m) =>
        m.gramWeight > 0 && m.disseminationText !== "Quantity not specified",
    )
    .sort((a, b) => a.rank - b.rank)
    .map((m) => serving(m.disseminationText, per100, m.gramWeight));
  return [
    {
      id: food.fdcId,
      // USDA shorthand: "not further specified" and "not specified as to fat".
      name: food.description
        .replace(/\bNFS\b/, "plain")
        .replace(/\bNS as to (.+)$/, "$1 not specified"),
      brand: null,
      servings: [...servings, serving("g", per100, 1)],
    },
  ];
}

const units: Record<string, string> = { g: "g", grm: "g", ml: "ml", mlt: "ml" };

function toPackagedFood(food: UsdaFood): Food[] {
  const per100 = nutritionPer100(food);
  if (!per100) return [];
  const unit = units[food.servingSizeUnit?.toLowerCase() ?? ""];
  const size = food.servingSize;
  const household = food.householdServingFullText;
  const servings = [serving(unit ?? "g", per100, 1)];
  if (unit && size && size > 0) {
    const amount = `${size} ${unit}`;
    const label = !household
      ? amount
      : household.includes("(")
        ? household // already gives its size, like "1 pouch (26g)"
        : `${household} (${amount})`;
    servings.unshift(serving(label, per100, size));
  }
  return [
    {
      id: food.fdcId,
      name: food.description,
      brand: food.brandName ?? food.brandOwner ?? null,
      servings,
    },
  ];
}

/** Null if USDA has no figure for something, so it never shows as 0. */
function nutritionPer100(food: UsdaFood): Nutrition | null {
  const value = (id: number) =>
    food.foodNutrients?.find((n) => n.nutrientId === id)?.value;
  const calories = value(1008);
  const protein = value(1003);
  const carbs = value(1005);
  const fat = value(1004);
  if (calories == null || protein == null || carbs == null || fat == null)
    return null;
  return { calories, protein, carbs, fat };
}

function serving(label: string, per100: Nutrition, size: number): Serving {
  return {
    label,
    nutrition: {
      calories: (per100.calories * size) / 100,
      protein: (per100.protein * size) / 100,
      carbs: (per100.carbs * size) / 100,
      fat: (per100.fat * size) / 100,
    },
  };
}
