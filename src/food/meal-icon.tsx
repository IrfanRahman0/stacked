import type { ReactNode } from "react";
import type { Meal } from "./entries";

const line = {
  fill: "none",
  stroke: "var(--detail, currentColor)",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** currentColor is the meal's color, --detail the lines, --behind what is under it. */
export const mealIcons: Record<Meal, ReactNode> = {
  breakfast: (
    <>
      <path
        className="white-part"
        d="M46 6C68 2 74 22 84 34C98 50 96 80 72 88C52 95 40 86 26 84C6 80 2 60 10 46C16 34 18 12 46 6Z"
        fill="var(--detail, currentColor)"
      />
      <circle cx="50" cy="50" r="20" fill="var(--breakfast)" />
    </>
  ),
  lunch: (
    <>
      <path d="M58 46L84 4M70 46L97 10" {...line} strokeWidth="5" />
      <path
        className="white-part"
        d="M12 46Q14 28 26 34Q34 18 46 30Q60 22 64 46Z"
        fill="var(--detail, currentColor)"
      />
      <path
        d="M4 50H96C96 72 82 86 68 90V96H32V90C18 86 4 72 4 50Z"
        fill="currentColor"
      />
    </>
  ),
  dinner: (
    <>
      <circle cx="50" cy="50" r="29" fill="currentColor" />
      <circle
        cx="50"
        cy="50"
        r="18"
        fill="none"
        stroke="var(--behind)"
        strokeWidth="3"
      />
      <path
        d="M4 12V32Q4 40 10 40V90M10 12V40M16 12V32Q16 40 10 40M90 90V12Q80 24 82 54H90"
        {...line}
        strokeWidth="4"
      />
    </>
  ),
  snacks: (
    <>
      <path
        d="M50 30C36 18 8 22 8 54C8 78 26 96 38 96C44 96 46 93 50 93C54 93 56 96 62 96C74 96 92 78 92 54C92 22 64 18 50 30Z"
        fill="currentColor"
      />
      <path d="M50 28Q50 16 44 6" {...line} strokeWidth="5" />
      <path
        d="M54 18Q60 2 80 4Q76 22 54 18Z"
        fill="var(--detail, currentColor)"
      />
    </>
  ),
};

export const MealIcon = ({ meal }: { meal: Meal }) => (
  <svg className="meal-icon" viewBox="0 0 100 100" aria-hidden="true">
    {mealIcons[meal]}
  </svg>
);
