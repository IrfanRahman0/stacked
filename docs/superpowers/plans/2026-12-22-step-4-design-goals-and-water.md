# Step 4: Design, Goals and Water Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the approved preview into the real front page, running on real food, with goals, water in liters, ten food pictures and four styles.

**Architecture:** The server reads the day, week, goals and water and renders the page. Small client parts handle only what needs the browser: motion, the pickers and the style switch. The math behind the food pictures is plain functions, tested apart from the drawings. Every style is one block of CSS variables, so no component knows which style is on.

**Tech Stack:** Nothing new to install. Fonts through `next/font/google`, charts as plain SVG, motion with CSS and the browser's own Web Animations API.

**Spec:** `docs/superpowers/specs/2026-12-22-calorie-tracker-design.md`

**Drawing reference:** `design-previews/index.html` (on this PC only, not in Git). Copy its shapes, colors, sizes and timings. Do not copy its string-built HTML, its made-up data, or its unused older ideas. Keep the folder until the user has approved the finished page.

## Global Constraints

- The constraints of steps 1 to 3 still apply. Branch: `design`, one commit per task. Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- Default style Black; also White, Ember and Midnight gold. Food pictures keep the same colors and outlines in all four.
- Water is stored in whole milliliters and shown in liters: "1.25 of 2 liters", then "5 of 8 glasses, 250 ml each". One glass is 250 ml.
- Weight stays in pounds.
- Every read and write matches the current user's id. Guests get every feature.
- Pictures are React elements. No food name is ever put on the page as raw HTML.
- Text contrast is at least 4.5 to 1 in every style and section. Buttons are at least 44 px tall. Everything works by keyboard and at 375 px wide.
- Nothing moves when the device asks for reduced motion.

## Decisions

- **Goals before one is set:** 2,000 calories and 2,000 ml, labelled "Starting goal. Change it to yours." No goal weight. These are placeholders, not advice.
- **Allowed goals:** calories 1,200 to 5,000 in steps of 50; water 1,000 to 4,000 ml in steps of 250; goal weight uses the same limits as a weight, or empty.
- **Weekly goal is 7 times the daily goal.** Moving today's target after a high or low day is the "flexible week" in step 8. Until then the daily goal stays the number the user picked.
- **A goal change applies from the current week on.** Past weeks keep the goal they had, so goals are saved by week.
- **Style is remembered in the browser (`localStorage`), food picture in a cookie.** The style must be known before the first paint, and the cookie lets the server draw the right food straight away. Both belong to the device, like light and dark mode, so neither needs the database.
- **The heading says "1,146 calories left", with the date below it,** because the page can show any day, not only today.
- **Checked and dropped:** a page that works without JavaScript. The browser has to say what day it is, so the log already needs it.
- **Left for later:** last 84 days and month by month (step 7); what still fits and calorie burn (step 8). Protein, carbs and fat goals: not asked for, left out.

## Review Focus

1. A food with 0 calories (diet soda, water): no layer, no division by zero, still listed in its meal. (Task 3)
2. A day far over the goal, or 60 foods in one day: the picture still fits and every bar stops at full. (Tasks 3 and 4)
3. A guest with goals and water logs in to an account that already has its own: the account's stay, nothing is lost half way. (Task 1)
4. Two quick presses of "Add a glass", or two open tabs: both count. (Task 1)
5. A piece that starts its animation hidden must not restart forever or stay hidden. This happened in the preview. (Task 6)

## File Structure

| File | Responsibility |
|---|---|
| `src/goals/goals.ts`, `actions.ts`, `goals-form.tsx` | Check, save and read goals; the goals section |
| `src/water/water.ts`, `actions.ts`, `water-bar.tsx` | Check, save and read water; the water bar |
| `src/look/styles.css`, `style-switch.tsx`, `style-script.tsx` | The four styles, the switch, no flash on load |
| `src/look/arrive.tsx`, `count-up.ts` | Motion on scroll |
| `src/food/pictures/math.ts` | Which ingredient a food becomes, layer heights, piece counts |
| `src/food/pictures/layered.tsx` | Burger, parfait, cake, pancakes |
| `src/food/pictures/pieces.tsx` | Pizza, ice cream, sushi, corn, boba tea, salad |
| `src/food/pictures/food-picture.tsx`, `food-picker.tsx` | The big picture with its motion; the "Pick your food" window |
| `src/food/add-ring.tsx`, `meal-icon.tsx` | "Add food" and its four meals; the four meal pictures |
| `src/food/day-log.tsx` | Front page top and today's meals |
| `src/food/share-pie.tsx`, `src/food/week-chart.tsx`, `src/weights/weight-chart.tsx` | The sections further down |

---

### Task 1: Save goals and water

**Files:** Create `src/goals/goals.ts`, `src/goals/actions.ts`, `src/water/water.ts`, `src/water/actions.ts`, one new migration. Modify `src/db/schema.ts`, `src/dates.ts`, `src/food/entries.ts`, `src/auth/move-guest-data.ts`. Tests beside each, and `src/auth/guest.test.ts`.

**Interfaces:**
- Produces:

```ts
mondayOf(date: string): string;                                   // src/dates.ts
type Goals = { calories: number; waterMl: number; pounds: number | null };
const startingGoals: Goals;                                       // 2000, 2000, null
parseGoals(input: unknown): Goals | null;
saveGoals(db, userId, date, goals): Promise<void>;                // saved under mondayOf(date)
getGoals(db, userId, date): Promise<Goals | null>;                // newest saved for that week or earlier
saveGoalsAction(date: unknown, input: unknown): Promise<{ error?: string }>;
addWater(db, userId, date, ml): Promise<void>;                    // ml is 250 or -250
getWater(db, userId, date): Promise<number>;                      // 0 when none
addWaterAction(date: unknown, ml: unknown): Promise<{ error?: string }>;
listWeek(db, userId, date): Promise<{ date: string; calories: number }[]>; // always 7, Monday first
```

- Tables: `goals` (user_id, week, calories integer, water_ml integer, pounds numeric(5,1) null; key user_id + week) and `water` (user_id, date, ml integer; key user_id + date). Both `onDelete: "restrict"`, like `weights`.

- [ ] **Step 1: Write the failing tests**

```ts
test("the week starts on Monday, also from a Sunday and across a year", ...) // 2026-12-27 -> 2026-12-21; 2027-01-01 -> 2026-12-28
test("goals outside the limits, or not numbers, are refused", ...)  // 1199, 5001, 999 ml, 4001 ml, "abc", null, 1e999
test("a new goal counts from this week on and past weeks keep theirs", ...)
test("saving twice in one week keeps the last one", ...)
test("two glasses added at the same moment both count", ...)        // Promise.all -> 500
test("taking a glass away after adding two leaves one", ...)            // 250
test("water never goes below 0 or above 10,000 ml", ...)
test("only one glass at a time is accepted", ...)                   // 249, 1000000, "250; drop" -> error, nothing saved
test("the week always has seven days and skips other people's food", ...)
test("guest goals and water move to a new account", ...)
test("an account's own goals and water win over the guest's", ...)  // water: per day; goals: guest goals move only if the account has none
```

- [ ] **Step 2: Run them.** `npm test -- src/goals src/water src/dates.test.ts src/auth/guest.test.ts` Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** Add water in one SQL statement, so quick presses cannot overwrite each other: insert `greatest(0, change)`, and on conflict set `least(10000, greatest(0, water.ml + change))`. Use the change itself there, not `excluded.ml`, which is already raised to 0 for Undo. `listWeek` groups by date in SQL. Make the migration with `npm run db:generate -- --name goals_and_water`. Extend `moveGuestData` inside its existing transaction.
- [ ] **Step 4: Run all tests.** `npm test` Expected: PASS.
- [ ] **Step 5: Commit** `Save goals and water`

### Task 2: The four styles

**Files:** Create `src/look/styles.css`, `src/look/style-switch.tsx`, `src/look/style-script.tsx`. Modify `src/app/layout.tsx`, `src/app/globals.css`. Test `src/look/styles.test.ts`, `src/look/style-switch.test.tsx`.

**Interfaces:**
- Produces: `<html data-style="black | white | ember | midnight">`. Sections carry `data-tone="front | meals | share | goals | week | weight"`; the tone in the middle of the screen is set on `<body>`. CSS variables `--page --panel --ink --line --track --fill --onbar --accent --onaccent --breakfast --lunch --dinner --snacks --protein --carbs --fat`. Food colors are separate fixed variables (`--bun --patty --cheese --leaf --tomato --cream --berry --scoop --tea --edge`), set once.
- `<StyleSwitch />`: four buttons named Black, White, Ember, Midnight gold, with `aria-pressed`.

- [ ] **Step 1: Write the failing tests**

```ts
test.each(everyStyleAndTone)("%s %s is readable", ...)   // reads styles.css; ink on page, onaccent on accent, onbar on fill: at least 4.5
test("no style changes a food color", ...)               // food variables appear once in styles.css
test("the switch marks the current style", ...)
test("an unknown saved style falls back to Black", ...)
```

- [ ] **Step 2: Run them.** `npm test -- src/look` Expected: FAIL.
- [ ] **Step 3: Implement.** Values come from blocks 7, 15, 16 and 17 of the preview. If a pair misses 4.5, change the text color, not the palette. Follow `guides/preventing-flash-before-hydration.md`: a small inline script sets `data-style` before the first paint, with `suppressHydrationWarning` on `<html>`. Saving must not fail when the browser blocks storage. Fonts: Schibsted Grotesk for text, Sofia Sans Extra Condensed 900 for headings. Remove the old light/dark variables.
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `Add four styles and a switch`

### Task 3: The ten food pictures

**Files:** Create the files in `src/food/pictures/`. Test `src/food/pictures/math.test.ts`, `src/food/pictures/pictures.test.tsx`.

**Interfaces:**
- Consumes: `Entry` from `src/food/entries.ts`, food color variables from Task 2.
- Produces:

```ts
type Kind = "protein" | "fat" | "carb";
kindOf(entry: Nutrition): Kind;            // protein if 25%+ of calories; else fat if over 35%; else carb
layersOf(entries: Entry[], goal: number): { id: string; kind: Kind; name: string; y: number; height: number }[];
piecesOf(entries: Entry[], goal: number, count: number): { kind: Kind; name: string; part: number }[]; // part 0 to 1, the newest piece grows
const pictures: Record<PictureName, { label: string; explain: string; Draw: Component }>;  // ten, burger first
isPicture(value: unknown): value is PictureName;
<FoodPicture name entries goal />          // role="img", label "A burger with 4 foods, 48% of your goal"
<FoodPicker current entries goal />        // "Change food" button and "Pick your food" window
```

- [ ] **Step 1: Write the failing tests**

```ts
test("chicken is protein, peanut butter is fat, a banana is carb", ...)
test("a food with 0 calories is a carb with no layer", ...)
test("layers add up to the share of the goal and never pass the top", ...)   // half the goal, exactly the goal, three times the goal, 60 foods
test("adding a food never changes the kind or order of the ones below it", ...)
test("pieces fill from the first up, and the newest is partly grown", ...)
test.each(allTen)("%s draws an empty day, a normal day and a day over the goal", ...) // no NaN or undefined; the topping only at the goal
test("a food name with HTML in it stays text", ...)                          // <img onerror> shows as text
test("a made-up picture name in the cookie falls back to the burger", ...)
```

- [ ] **Step 2: Run them.** `npm test -- src/food/pictures` Expected: FAIL.
- [ ] **Step 3: Implement the math, then the drawings,** one picture at a time from the preview's `ideas`, `parts`, `stack`, `pile` and `frame`. Give clip paths unique ids with `useId`, because the picker shows the same picture twice. The picker is a `<dialog>`, scrolls on small screens, and saves the choice in the cookie `food` for a year.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `Draw the day as a food`

### Task 4: The front page

**Files:** Create `src/food/add-ring.tsx`, `src/food/meal-icon.tsx`, `src/water/water-bar.tsx`. Modify `src/food/day-log.tsx`, `src/food/entry-row.tsx`, `src/app/page.tsx`, `src/auth/account-bar.tsx`, `src/dates.ts` if a formatter is needed. Test `src/food/pages.test.tsx`, `src/water/water-bar.test.tsx`.

**Interfaces:**
- Consumes: everything Tasks 1 to 3 produce.
- Produces: the top of the page in the preview's order: top bar with name, account and style switch; heading; picture with "Change food" and "Add food"; daily, weekly and water bars; then today's meals. Keeps `id="day"`, the day links, and one `role="status"` line with the day's calories, protein, carbs and fat, because the focus code and the browser test rely on them.
- `liters(ml: number): string` in `src/water/water.ts`: 1250 gives "1.25", 2000 gives "2".

- [ ] **Step 1: Write the failing tests**

```ts
test("under, at and over the goal: '1,146 calories left', '0 calories left', '123 calories over'", ...)
test("the daily bar gives each meal its share, and protein, carbs and fat in grams", ...)
test("bars stop at full when the day or week is over", ...)
test("water reads 1.25 of 2 liters, and 5 of 8 glasses, 250 ml each", ...)
test("Undo is off when there is no water", ...)
test("Add food opens four meals, each linking to that meal on the day shown", ...)
test("a visitor with nothing saved sees the page with the starting goal", ...)
```

- [ ] **Step 2: Run them.** `npm test -- src/food src/water` Expected: FAIL.
- [ ] **Step 3: Implement.** "Add food" is a real `<button>` opening a `<dialog>`; the meals inside are links to `/add`. Each meal section keeps its own add link. Meals show the four pictures from the preview's `icons`. Water buttons update at once with `useOptimistic` and go back with a message if saving fails.
- [ ] **Step 4: Run** `npm test`. Expected: PASS. Then look at it in all four styles at 375 and 1280 wide.
- [ ] **Step 5: Commit** `Build the front page`

### Task 5: The sections further down

**Files:** Create `src/food/share-pie.tsx`, `src/goals/goals-form.tsx`, `src/food/week-chart.tsx`, `src/weights/weight-chart.tsx`. Modify `src/app/page.tsx`, `src/weights/weights.ts`, `src/weights/weight-list.tsx`, `src/weights/weight-form.tsx`. Tests beside each.

**Interfaces:**
- Consumes: `total`, `listWeek`, `getGoals`, `saveGoalsAction`, `liters`.
- Produces: sections "Where it came from", "Goals", "Your week" and "Weight", in that order after "Today's meals". `listWeights` takes a limit; the chart uses the last 90 days, placed by date, so gaps look like gaps.

- [ ] **Step 1: Write the failing tests**

```ts
test("the pie's shares follow calories, 4 per gram of protein and carbs, 9 of fat, and show 100% in all", ...)
test("one kind only draws a full circle", ...)
test("an empty day says what is needed instead of an empty chart", ...)       // pie, week, weight
test("the week shows seven days, marks the day shown, and the goal line", ...)
test("one weight shows a point, two or more a line", ...)
test("each chart's numbers can be read without seeing it", ...)
test("goal sliders show '2 liters, 8 glasses' and keep the entered value after an error", ...)
```

- [ ] **Step 2: Run them.** `npm test` Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** Sliders are `<input type="range">` with a Save button, so one drag is one save and not fifty. Before a goal is saved, show the "Starting goal" note.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `Add goals, week, share and weight sections`

### Task 6: Motion

**Files:** Create `src/look/arrive.tsx`, `src/look/count-up.ts`. Modify `src/food/pictures/food-picture.tsx`, `src/look/styles.css`, the sections. Test in `e2e/motion.spec.ts`, because only a real browser can show it.

**Interfaces:**
- Produces: `<Arrive as="h2" move="lift">`; moves `lift roll sweep side rise draw wipe arrive`, from the preview.

- [ ] **Step 1: Write the failing browser tests**

```ts
test("a heading plays again after scrolling away and back, from above and from below", ...)
test("nothing restarts while the page is still", ...)     // no animationstart for 1.5 seconds after settling
test("nothing on screen stays hidden, at the top, middle and bottom", ...)
test("adding a food drops it in and slides the layers above it", ...)
test("the food builds again when you scroll back to it", ...)
test("with reduced motion nothing moves and everything is visible", ...)
```

- [ ] **Step 2: Run them.** `npm run test:browser` Expected: the new tests FAIL.
- [ ] **Step 3: Implement** from the preview's `watcher`, `leaving`, `stage` and `settle`. A piece counts as gone only when its real position is off screen, not when it is clipped. Pieces are hidden by the script, never by the server's HTML, so a failed script cannot hide the page.
- [ ] **Step 4: Run** `npm run test:browser`. Expected: PASS.
- [ ] **Step 5: Commit** `Bring the page to life`

### Task 7: The other pages and the full check

**Files:** Modify `src/app/add/page.tsx`, `src/food/search-results.tsx`, `src/food/add-food-form.tsx`, `src/app/login/page.tsx`, `src/app/signup/page.tsx`, `src/auth/auth-form.tsx`, `e2e/food-log.spec.ts`, `README.md`.

- [ ] **Step 1: Extend the browser journey first.** A new visitor changes the calorie goal, adds two glasses ("0.5 of 2 liters"), picks Pizza, picks Ember, adds a banana through "Add food", reloads and finds all of it, signs up and still has it. Run at 1280 and 375 wide. Expected: FAIL only where a page is not done yet.
- [ ] **Step 2: Give search, login and sign up the same look.** No change to what they do.
- [ ] **Step 3: Run everything.** `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run test:browser`. Expected: PASS.
- [ ] **Step 4: Check by hand** in all four styles at both widths: keyboard only, 200% zoom, a day over the goal, an empty day, no sideways scrolling, no console errors.
- [ ] **Step 5: Update the README** with what the site does now, and commit `Finish the design`

## After the last task

One fresh reviewer checks the whole branch, with Review Focus above. Fix what matters, then show the user the real page. Merge and upload only when they say so. After their approval, ask before deleting `design-previews/`, and remove its entry from `.claude/launch.json`.
