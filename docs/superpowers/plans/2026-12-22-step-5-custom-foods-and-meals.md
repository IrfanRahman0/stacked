# Step 5: Custom Foods and Meals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A user can save a food the database doesn't have, or a meal they already logged, and add it again in one search.

**Architecture:** One new table, `custom_foods`. A saved food is turned into the same `Food` shape USDA results have, so `AddFoodForm` and `addEntryAction` add it without changes. A saved meal is a custom food whose numbers are the sum of a logged meal, added up on the server.

**Tech Stack:** Nothing new to install.

**Spec:** `docs/superpowers/specs/2026-12-22-calorie-tracker-design.md`, "Custom foods and meals"

## Global Constraints

- The constraints of steps 1 to 4 still apply. Branch: `custom-foods`, one commit per task. Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- Every read and write matches the current user's id. Guests get the feature, and their foods move to the account.
- Changing or deleting a saved food never changes a logged day (entries already keep their own copy).
- No underlines, text at weight 600 or more, links as bubbles, works by keyboard and at 375 px wide.

## Decisions

- **Meals are saved from the log, not built in a separate screen.** Log the foods as usual, then "Save as a meal" under breakfast, lunch, dinner or snacks. It reuses the search, amounts and totals that exist. The spec's `custom_meal_items` table is not needed: a saved meal keeps the totals, not the ingredients. **Cost:** to change an ingredient, the user logs the meal again and saves it again.
- **What to fill in:** name, what one serving is (starts as "1 serving"), and calories are required. Protein, carbs and fat can be left empty and count as 0; the form says so.
- **Limits** are the ones entries already have: names and servings up to 300 characters, calories up to 10,000, protein, carbs and fat up to 1,000 g.
- **Saved foods show before anything is typed** on the Add food page, newest first, and above USDA results in a search. They still show when USDA is down.
- **Search in saved foods:** every typed word must match a word in the name, ignoring capitals and plural endings.
- **Two saved foods may share a name.** Refusing would block "Mom's rice" in two sizes.
- **Left out:** photos, barcodes, folders, sharing, ingredients.

## Review Focus

1. A saved food with only calories: pie, macros and pictures still work. (Task 2)
2. Saving an empty meal, or one whose total passes the limits: a clear message, nothing saved. (Task 3)
3. Someone sending another user's food id to edit or delete it: nothing happens. (Task 1)
4. A guest with saved foods logs in to an account that has its own: both sets are kept. (Task 1)
5. Pressing Save twice quickly saves one food. (Task 2)

---

### Task 1: Save custom foods

**Files:** Modify `src/db/schema.ts`, `src/auth/move-guest-data.ts`, `src/auth/guest.test.ts`, `src/food/entries.ts`, `src/food/usda.ts`. Create `drizzle/0005_*.sql` (`npm run db:generate`), `src/food/custom-foods.ts`, `src/food/custom-foods.test.ts`.

**Interfaces:**
- Table `custom_foods`: `id` uuid, `userId` (onDelete restrict, indexed), `name`, `serving`, `calories`, `protein`, `carbs`, `fat` (double precision), `createdAt`.
- `type CustomFood = { id: string; name: string; serving: string } & Nutrition`
- `parseCustomFood(input: unknown): Omit<CustomFood, "id"> | null`, built on `parseNumber` and `isShortText`, now exported from entries.ts; an empty protein, carbs or fat becomes 0.
- `saveCustomFood(db, userId, food, id?: string): Promise<void>` adds, or changes the user's own food when `id` is given
- `deleteCustomFood(db, userId, id: string): Promise<void>`
- `listCustomFoods(db, userId, query?: string): Promise<CustomFood[]>` newest first
- usda.ts exports `simplify`.

- [ ] Write failing tests: `parseCustomFood({ name: "Mom's rice", serving: "1 bowl", calories: "350", protein: "", carbs: "70", fat: "" })` gives numbers with protein 0 and fat 0; no name, no calories, `calories: "-1"` and `"10001"` give null; query "berries" finds "Berry pie" and "rice bowl" does not find "Rice"; user B cannot list, change or delete A's food; changing and deleting a food leaves a logged entry as it was; a guest's foods join the account's own.
- [ ] Run `npx vitest run src/food/custom-foods.test.ts src/auth/guest.test.ts`. Expected: the new tests fail.
- [ ] Add the table, migration, functions and the `moveGuestData` line.
- [ ] Run them again. Expected: pass. Commit "Save custom foods".

### Task 2: Add your own food

**Files:** Modify `src/food/actions.ts`, `src/food/actions.test.ts`, `src/food/add-food-form.tsx` (the food's id may be text), `src/food/usda.ts` (`Food.id: number | string`), `src/app/add/page.tsx`, `src/app/globals.css`. Create `src/food/own-foods.tsx`, `src/food/own-food-form.tsx`, `src/food/own-foods.test.tsx`.

**Interfaces:**
- `saveCustomFoodAction(input: unknown, id?: string): Promise<{ error?: string }>` uses `userIdForSave()` for a new food and `getCurrentUser()` for a change, then `refresh()`
- `deleteCustomFoodAction(id: string): Promise<{ error?: string }>`
- `OwnFoods({ query, date, meal })`, server: the saved foods, each an `AddFoodForm` with "Edit" and "Delete" under a `<details>`, then a `<details>` titled "Add your own food" holding `OwnFoodForm`, its name already filled with the query.
- `OwnFoodForm({ food?: CustomFood; name?: string })`, client. The button is off while saving.

- [ ] Write failing tests: the action refuses missing calories with "Give it a name, a serving and calories from 0 to 10,000."; a saved food shows with its calories and an Add button; the form starts with the searched name.
- [ ] Run `npx vitest run src/food`. Expected: the new tests fail.
- [ ] Build the parts and place `OwnFoods` in its own Suspense above `SearchResults`, so a slow or broken USDA never hides it.
- [ ] Run again. Expected: pass. Commit "Add your own food".

### Task 3: Save a logged meal

**Files:** Modify `src/food/custom-foods.ts` and test, `src/food/actions.ts` and test, `src/food/day-log.tsx` and test. Create `src/food/save-meal.tsx`.

**Interfaces:**
- `mealAsFood(entries: Entry[], name: string)` returns `{ name, serving: "1 meal", ...total(entries) }`
- `saveMealAction(date: string, meal: string, name: string): Promise<{ error?: string }>` reads the entries from the database; the browser never sends the totals.
- `SaveMeal({ date, meal })`, client: "Save as a meal" opens a name field and Save, then says "Saved. Find it under Add food." It shows only when the meal has 2 or more foods.

- [ ] Write failing tests: 2 × 100 calories and 1 × 50 save as 250 calories with "1 meal"; an empty meal gives "Log some food first."; a total above the limits gives "This meal's numbers can't be saved."; the button is missing for 0 or 1 food.
- [ ] Run `npx vitest run src/food`. Expected: the new tests fail.
- [ ] Build it. Run again. Expected: pass. Commit "Save a logged meal".

### Task 4: Check the whole thing

**Files:** Create `e2e/own-foods.spec.ts`. Modify `README.md`, the spec (Data table: `custom_foods` replaces the two planned tables).

- [ ] Browser test at 1280 and 375 wide: search "zzz" finds nothing; add "Mom's rice", 350 calories; add it to lunch; the day drops by 350; change it to 400, and the logged lunch still says 350; save a two-food breakfast as "My breakfast" and add it on the next day; sign up and both are still there; delete one, and it leaves the list.
- [ ] Look at it in all four styles, by keyboard, and at 200% zoom.
- [ ] Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run test:browser`. Expected: all pass. Commit.
- [ ] One fresh reviewer over `main..custom-foods` with the Review Focus. Fix what matters, test first.
- [ ] Show the user the real page before merging or uploading.
