# Step 3: Food Search and Daily Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Search for a food, add an amount of it to a meal, and see the day's calories, protein, carbs and fat.

**Architecture:** The server asks USDA, puts plain foods first and hands the page a small, clean list. A log entry keeps its own copy of the food's name and numbers, so past days never change. Search is an ordinary page with the query in its address, so it needs no extra API.

**Tech Stack:** Nothing new for the site itself. Adds Playwright for one full browser test, and GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-22-calorie-tracker-design.md`

## Global Constraints

- The constraints of the step 1 and step 2 plans still apply. Branch: `food-log`, one commit per task.
- `USDA_API_KEY` stays on the server, is sent in the `X-Api-Key` header (never in an address, where it would end up in logs), and is never printed.
- Automated tests never call USDA. They use saved example answers with no key in them.
- Every read, change or delete of an entry matches on both the entry's id and the current user's id.
- Totals only. Targets come with weekly goals.
- Plain look. Design is the next step.

## What was checked against USDA on 2026-12-22

- Use **`Survey (FNDDS)`** for plain foods and **`Branded`** for packaged ones. Survey foods are described as eaten and carry their servings (`foodMeasures`) in the search answer, so no second request is needed. The `Foundation` and `SR Legacy` sets lack this and rank worse.
- USDA's own order is poor ("milk" gives coconut milk, then crackers). The rule in Task 1 put the plain food first for most of 14 common searches.
- Nutrition is per 100 g, or per 100 ml for branded drinks. Nutrient ids: calories 1008, protein 1003, fat 1004, carbs 1005. An id can appear twice; use the first.
- Branded units come as `g`, `GRM`, `ml`, `MLT`, and occasionally `MG`. A few have no household serving text.
- About 1 in 490 survey foods has no calories ("Milk, human").
- A lone `"` returns 400. A bad key returns 403. Searches took 1 to 1.7 seconds. The limit is 3,600 an hour.

## Review Focus

1. USDA is slow, down, out of quota, or the key is missing: search says so, and the log keeps working. (Task 1, Task 3)
2. Someone guesses another person's entry id: nothing is shown, changed or deleted. (Task 2)
3. A food has no calorie data: it is left out, never shown as 0. (Task 1)
4. The page is left open past midnight: food goes to the day shown on the page. (Task 3)
5. Odd input, such as `"`, 0, a negative amount, `1e999` or very long text: a clear message or no results, never a crash. (Tasks 1 and 2)

## File Structure

| File | Responsibility |
|---|---|
| `src/food/usda.ts` | Ask USDA, clean and rank the answer |
| `src/food/entries.ts` | Check, save, list, change and delete entries; add up totals |
| `src/food/actions.ts` | Add, change and delete from the page |
| `src/food/add-food-form.tsx`, `src/food/day-log.tsx`, `src/food/entry-row.tsx` | The visible parts |
| `src/app/add/page.tsx` | Search page |
| `src/dates.ts` | `localDate` and `isCalendarDate`, moved here from `src/weights` |
| `src/auth/user-for-save.ts` | Current user's id, creating a guest if needed; moved out of the weight action |
| `e2e/food-log.spec.ts`, `playwright.config.ts`, `.github/workflows/test.yml` | Full browser test and automatic checks |

---

### Task 1: Search USDA

**Files:** Create `src/food/usda.ts`, `src/food/usda-example.json`. Modify `.env.example`, `README.md`. Test `src/food/usda.test.ts`.

**Interfaces:**
- Produces:

```ts
type Nutrition = { calories: number; protein: number; carbs: number; fat: number };
type Serving = { label: string; nutrition: Nutrition };          // nutrition for ONE of this serving
type Food = { id: number; name: string; brand: string | null; servings: Serving[] };
type SearchResult = { ok: true; foods: Food[] } | { ok: false };
searchFoods(query: string): Promise<SearchResult>;
```

- [ ] **Step 1: Save an example answer.** Trim real answers for "banana", "milk" and "cheerios" down to the fields used, 5 to 8 foods each, including "Milk, human".

- [ ] **Step 2: Write the failing tests** (`fetch` is replaced)

```ts
test("plain foods come before packaged ones, simplest first", ...) // "banana": first is "Banana, raw"; "milk": "Milk, NFS"
test("bananas finds the same first result as banana", ...)
test("a serving's numbers are worked out from 100 g", ...)         // 97 kcal per 100 g, "1 banana" 126 g: 122.22
test("every food can also be logged by the gram", ...)             // last serving is "g", 0.97 kcal
test("a branded drink is measured in ml", ...)                     // MLT becomes "ml"
test("a food without calories is left out", ...)
test("servings marked 'Quantity not specified' are left out", ...)
test("the key is sent as a header and is not in the address", ...)
test.each(["", " ", "a".repeat(101)])("does not ask USDA about %j", ...)     // ok, no foods, fetch not called
test("a search USDA rejects as invalid has no results", ...)       // 400: ok true, foods []
test.each([403, 429, 500])("USDA answering %i means unavailable", ...)       // ok false
test("a timeout or a missing key means unavailable", ...)          // ok false, and the key is never logged
```

- [ ] **Step 3: Run them.** Expected: FAIL, the module does not exist.

- [ ] **Step 4: Implement `searchFoods`**

Two POSTs to `https://api.nal.usda.gov/fdc/v1/foods/search` at the same time, with `requireAllWords: true` and an 8-second timeout: survey foods (`pageSize` 200, keep the best 15) and branded foods (`pageSize` 15). The address can be replaced with `USDA_API_URL`, which the browser test needs. If either request fails, the search counts as unavailable.

Ranking for survey foods, lowest first. Compare lowercase words with a plural ending removed:

1. 0 if the text before the first comma equals the query, 1 if the name starts with it, 2 otherwise
2. then 0 if one of the comma-separated parts is exactly `NFS`, `raw` or `whole`, 1 otherwise
3. then the shorter name, then USDA's order

Display `NFS` ("not further specified") as "plain": "Milk, NFS" reads "Milk, plain". Servings follow USDA's `rank`, with `g` or `ml` last. A branded food's serving is its household text plus size, such as "1 bowl (28 g)", or just the size. A branded food in any other unit, such as `MG`, offers only `g`.

- [ ] **Step 5: Run `npm test`, `npm run lint` and `npx tsc --noEmit` at the same time.** Expected: all pass. Then try 10 everyday foods against the real USDA once, and show the user the top results.

- [ ] **Step 6: Commit** as `Add USDA food search`.

---

### Task 2: Save food entries

**Files:** Create `src/food/entries.ts`, `src/dates.ts`, a new file in `drizzle/`. Modify `src/db/schema.ts`, `src/auth/move-guest-data.ts`, `src/weights/*` (moved date helpers). Test `src/food/entries.test.ts`, `src/auth/guest.test.ts`.

**Interfaces:**
- Consumes: `Nutrition` from Task 1.
- Produces: table `food_entries`; `meals = ["breakfast", "lunch", "dinner", "snacks"] as const`; and

```ts
type NewEntry = { date: string; meal: Meal; name: string; serving: string; quantity: number } & Nutrition;
type Entry = NewEntry & { id: string };                          // nutrition is for ONE serving
parseEntry(input: unknown): NewEntry | null;
parseQuantity(input: unknown): number | null;
addEntry(db, userId, entry: NewEntry): Promise<void>;
listEntries(db, userId, date): Promise<Entry[]>;                  // oldest first
changeQuantity(db, userId, id, quantity): Promise<void>;
deleteEntry(db, userId, id): Promise<void>;
total(entries: Entry[]): Nutrition;
```

Storing one serving's numbers plus a quantity means a changed amount never drifts through rounding. A typed-in custom meal later fits the same table as "1 meal".

- [ ] **Step 1: Write the failing tests**

```ts
test("adds up a day", ...)                 // 2 x 100 kcal and 1.5 x 80 kcal: 320, and each macro likewise
test("lists only that day and that user", ...)
test("another user can't change or delete an entry", ...)        // the entry is unchanged
test("changing the quantity keeps the food's own numbers", ...)
test.each([0, -1, "abc", "", "1e999", 10001, null])("refuses the quantity %j", ...)
test.each([/* bad date, unknown meal, empty name, name over 200, negative or missing or huge nutrition */])(
  "refuses an entry with %s", ...)
test("an id that isn't an id is ignored, not a crash", ...)
```

In `guest.test.ts`, add `food_entries` to `addRow`. Also add: a guest's foods and the account's foods on the same day are both kept.

- [ ] **Step 2: Run them.** Expected: FAIL. The existing "every table that belongs to a user" test must fail too as soon as the table exists, which proves the safety net works.

- [ ] **Step 3: Implement**

`food_entries`: `id` uuid with a random default; `userId` with `onDelete: "restrict"`; `date`; `meal`; `name`; `serving`; `quantity`, `calories`, `protein`, `carbs` and `fat` as double precision; `createdAt`. Index on user and date. Limits: quantity above 0 up to 10,000; calories per serving 0 to 10,000; each macro 0 to 1,000. `moveGuestData` moves every entry; nothing can clash.

- [ ] **Step 4: Run `npm test`, `npm run lint` and `npx tsc --noEmit` at the same time.** Expected: all pass.

- [ ] **Step 5: Commit** as `Save food entries and move them with a guest`.

---

### Task 3: The pages

**Files:** Create `src/food/actions.ts`, `src/food/add-food-form.tsx`, `src/food/day-log.tsx`, `src/food/entry-row.tsx`, `src/app/add/page.tsx`, `src/auth/user-for-save.ts`. Modify `src/app/page.tsx`, `src/weights/actions.ts`. Test `src/food/actions.test.ts`, `src/food/day-log.test.tsx`, `src/app/add/page.test.tsx`.

**Interfaces:**
- Consumes: everything from Tasks 1 and 2, and `getCurrentUser()`.
- Produces: `userIdForSave(): Promise<string>`; `addEntryAction(entry: unknown)`, `changeQuantityAction(id: string, quantity: unknown)`, `deleteEntryAction(id: string)`, each returning `Promise<{ error?: string }>`.

- [ ] **Step 1: Write the failing tests**

```ts
test("a visitor's first food creates a guest and is saved", ...)
test("bad input shows an error and creates no guest", ...)
test("changing or deleting as a visitor does nothing and creates no guest", ...)
test("the day shows each meal, its foods and the totals", ...)   // calories whole, macros to 0.1
test("an empty day says 'Nothing logged yet.'", ...)
test("search shows brands and links back to the same day", ...)
test("search says when USDA is unavailable", ...)
// "Food search isn't available right now. Your log still works."
test("no results says so", ...)                                  // 'No foods found for "zzz".'
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement**

- **Home, `/?date=YYYY-MM-DD`:** the day's totals, the four meals, an "Add food" link for each, and Previous day, Today and Next day links. With no date or a bad one, a small browser script opens today by the visitor's own clock, because the server can't know their time zone. The weight form stays.
- **Add, `/add?date=…&meal=…&q=…`:** an ordinary search form with "Searching…" while it waits. Each result has a serving menu, a quantity (starting at 1, or 100 for grams and ml) and live calories. Adding returns to that same day.
- **Each entry:** name, amount and calories, a quantity that can be changed, and Delete. Delete acts at once; adding the food again is quick.
- Failed saves keep what was typed and show a message, as the weight form does. Every control has a label naming its food, such as "Delete Banana, raw".

- [ ] **Step 4: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass.

- [ ] **Step 5: Commit** as `Add food search page and daily log`.

---

### Task 4: One full journey, checked automatically

**Files:** Create `playwright.config.ts`, `e2e/food-log.spec.ts`, `.github/workflows/test.yml`. Modify `package.json`, `vitest.config.mts`, `.gitignore`, `README.md`.

- [ ] **Step 1: Ask the user before downloading** Playwright's test browser from Microsoft, about 150 MB.

- [ ] **Step 2: Write the test**

As a new visitor: search "banana", add one to breakfast, see the total change, reload, sign up, see it still there, change the quantity, delete it, and see the day empty. It runs its own copy of the site on port 3100, with a temporary database folder and a small stand-in for USDA, so it never touches real data or the key. Next.js allows one dev server per project, so it runs the built site.

- [ ] **Step 3: Run it.** Expected: PASS. Then break saving on purpose and confirm it fails.

- [ ] **Step 4: Add the GitHub workflow.** On every push: install, set up, lint, test, build and run the browser test. It needs no USDA key.

- [ ] **Step 5: Try the real thing in the browser pane** with real USDA searches, keyboard only and at phone width. Then have a separate reviewer check the step.

- [ ] **Step 6: Commit** as `Add full browser test and automatic checks`. Merge and upload when the user agrees, then confirm the checks pass on GitHub.

## Not in this step

Daily targets, custom meals, "log again", copying a day, barcode scanning, recent or favorite foods, and saving USDA's foods on this PC. Before going online, limit how often one visitor can search, since everyone would share the same hourly allowance.
