# Stacked, a calorie tracker: design

Status: approved 2026-12-22.

Items marked **(proposed)** were Claude's suggestions, accepted with the plan.

## Why

A calorie tracker built around your own ideas, and a resume project that shows real software engineering skills. You should be able to explain every part of it in an interview.

## Goals

- Log food quickly and see where the day and week stand.
- Weekly goals, repeat meals and custom meals.
- A design you can customize to your liking.
- Built one step at a time, with each step explained, shown working, and open to changes before the next.
- Saved and run on your PC. It goes online only when you say so.

## Not in the first version

- App store apps. The site can be installed on a phone's home screen once it is online.
- Barcode scanning, social features, AI features, exercise tracking.
- Meals that log themselves on a schedule. "Log again" comes first.
- Password reset by email. It needs an email service, so it must be added before strangers use the site.
- Clearing out abandoned guest users. Needed once the site is online.

## What would make this a failure

- Code you can't explain.
- One user being able to see or change another user's data.
- Past days changing because a food or meal was edited later.

## Features

### Accounts
Sign up and log in with email and password. An account is optional.

Guest mode (added 2026-12-22):
- The site opens straight into the tracker. The first time a visitor saves something, a guest user is created for that browser.
- Guests get every feature. A "Save your data with an account" link is always visible, with a note that guest data stays in this browser only.
- Signing up, or logging in to an existing account, moves everything the guest saved into that account. Nothing already in the account is replaced.
- If the move fails, the guest's data is kept.

Every page and every data request works only on the current user's own data, guest or not.

### Food search and daily log
- Search the USDA food database, choose an amount, and add it to breakfast, lunch, dinner or snacks.
- Edit or delete any entry.
- The daily view shows calories, protein, carbs and fat against the day's targets.
- If the USDA service is down, search says so. Custom meals, repeat meals and the log still work.

### Custom foods and meals
- For anything the USDA database does not have: one food or a whole meal. The user asked for this from the start and again on 2026-12-22.
- When a search finds nothing, or not the right thing, the results offer "Add your own food". Saved ones show up in later searches, above the USDA results.
- Give it a name and type in the numbers, or log a meal as usual and press "Save as a meal" to keep its totals under a name.
- Private to the user who made it.
- Editing or deleting one never changes days already logged.

### Repeat meals
- "Recent" on the Add food page lists the last five different foods the user logged. It is made from the log, so searches that led to nothing are not kept.
- "Log again today" on any past meal adds its foods to today.
- "Copy this day to today" adds every food from a past day to today. It adds to today and never replaces what is there. Copying to any other day was dropped on 2026-12-22, to keep it to one press.

### Weekly goals
You set a weekly calorie target. Protein, carbs and fat targets are optional and work the same way. The week starts on Monday **(proposed)**.

Today's target = (weekly target - the total from earlier days this week) / days left, including today.

Rules, all **(proposed)**:
- An earlier day with nothing logged counts as exactly on target. Forgetting to log should not give you extra food later.
- Today's target stays within 20% of the normal daily amount, so one big day never leads to an extreme target the next.
- Anything over or under at the end of the week does not carry into the next week.
- Changing a goal affects the current week onward. Past weeks keep the goal they had.

Example: 14,000 a week is 2,000 a day. Monday is on target and Tuesday is 300 over. The other five days become 1,940 each.

### Look (direction chosen 2026-12-22)
From several previews, the user picked a black front page with bright colors, a light red Add food button, and huge condensed headings. Sections further down change color.
- One flowing page, not separate screens: more information keeps arriving while scrolling, and the background color shifts smoothly between sections.
- The big progress picture is a burger that stacks up from the bottom. Each food is a layer, as thick as its calories. Mostly protein is a patty, mostly fat is cheese, the rest is salad. The top bun waits as a dashed outline at the daily goal and drops on when it is reached.
- The user can pick a different food picture from a "Change food" button. Sandwich, club and skewer are ruled out. This replaces the shape board.
- Food pictures keep the same colors and outlines in every style and share one level of detail: burger, pizza, ice cream, sushi, corn, boba tea, salad, parfait, cake, pancakes.
- Styles: Black (default), White, Ember and Midnight gold. Neon is out. The user approved this set on 2026-12-22. A switch in the top bar changes the style from anywhere on the page, keeps your place, and remembers the choice.
  - Black: page #161616, light red #ff7b76; last section pale green #dfe6cf, fading in slowly.
  - White: page #fff, text #161616, light red #ff7b76; the opposite of Black.
  - Ember: #001427, #708d81, #f4d58d, #bf0603, #8d0801.
  - Midnight gold: #000814, #001d3d, #003566, #ffc300, #ffd60a, plus two lighter blues to tell meals apart.
- Each meal has its own picture in its meal color: a fried egg for breakfast, a noodle bowl for lunch, a plate with fork and knife for dinner, an apple for snacks.
- New food drops in and lands softly, and layers above it slide to make room.
- Each piece arrives in its own simple way, and plays again every time it scrolls back into view, up or down. The food at the top also builds again: headings rise, meal shapes roll in, the pie sweeps open, bars grow, the weight line draws itself, numbers count up. Nothing moves for people who ask their device for less motion.

Ideas behind it:
- Example they like: loopsii.com. Light grey page, thin black lines, large bold headings, and a grid of flat shapes (circles, arches, triangles, leaves) in light blue, sage, lime, coral and soft orange. Take the feel, not their logo or exact artwork.
- Adding a meal starts by clicking a bold colored shape, like the coral circle in the example.
- On loopsii.com the shapes leave the grid as you scroll and form a ring around the coral circle. Idea for adding food: click the coral circle and the meals open around it as shapes.
- The daily, weekly and water bars are on the front page, at the top.
- Scrolling down brings up more and more detailed progress data, one full-width section at a time. Example they like for this: chandebootcamp.com (huge headings, sections that switch between dark and light, content appearing as you scroll).

### Progress bars (asked for 2026-12-22)
- A daily bar showing calories against the day's target, with protein, fat and carbs in grams under it.
- A weekly bar alongside it, showing calories against the week's target.

### Page sections (agreed 2026-12-22)
Front page: daily, weekly and water bars, and the shapes for adding meals. Then, scrolling down: today's meals; protein, fat and carbs as a pie chart; goals; the week; weight; habits (days logged, streak, most eaten); monthly averages. Quick to open, with no loading screen. Sections without enough data yet say what is needed.

### Goals section (asked for 2026-12-22)
Set and change the daily calories, water and goal weight, and see progress toward each.

### Extra features (agreed 2026-12-22, built after the design)
- What fits: foods you already eat that fit the calories left today.
- Your real calorie burn: worked out from logged food and weight change over a few weeks.
- Flexible week: after a high day, show how the week still adds up, never suggesting an unsafely low day.
- Day art: each logged day makes its own small pattern of shapes, building a poster over the year.
  - Built in step 7 for the last 84 days: one shape per day, colored by the meal with the most calories; an empty square is a day not logged. The section needs that explanation and a color key on the page.
- Type a meal: "2 eggs and a banana" finds both foods, to check before saving.

### Water (asked for 2026-12-22)
A water bar that fills toward a daily amount the user picks. Guests get it too. It shows liters first ("1.25 of 2 liters"), then glasses of 250 ml.

### History
Charts of daily calories against target, and body weight over time. Weight is a single optional number per day.

### Look and feel
Colors, fonts, spacing and corner shapes are defined in one place, so the look can change without touching the features. Light and dark mode. Early steps use a plain look; at step 4 you choose from a few directions.

The site must work on a phone screen, by keyboard, and with readable contrast.

## Approaches considered

### Website or app
| Option | Trade-off |
|---|---|
| **Website, installable on a phone (picked)** | One codebase, and a recruiter can try it from a link |
| Native phone app | Better phone features, but store setup and harder to demo |

### Database while building
Your PC has Node, npm, Git and VS Code. It does not have Docker or PostgreSQL.

| Option | Trade-off |
|---|---|
| **PGlite: PostgreSQL that runs inside the project (proposed)** | Nothing extra to install, and the same database language as the online version. Handles one app at a time, which is fine on your PC |
| Install PostgreSQL | Closest to the online version, but another program to set up and keep running |
| SQLite | Very simple, but the database code would need changing before going online |

## How it is built

- **TypeScript, React and Next.js:** the pages and the server code in one project.
- **PostgreSQL through Drizzle:** PGlite on your PC and a hosted PostgreSQL later. Drizzle keeps a written history of database changes.
- **Better Auth:** handles password storage and login sessions. Writing our own login security would be a risk, not a selling point.
- **USDA FoodData Central:** called only from the server, so the key never reaches the browser. You will need to request a free key yourself; it goes in a local file that Git ignores.
- **Vitest and Playwright:** tests for the logic, and for the main journeys in a real browser.
- **GitHub Actions:** runs the tests on every push, once the project is on GitHub.

## Data

| Table | Holds |
|---|---|
| users, sessions, accounts | Managed by Better Auth |
| log_entries | user, date, meal, name, amount, calories, protein, carbs, fat |
| custom_foods | user, name, serving, calories, protein, carbs, fat; a saved meal is one of these, with its totals |
| weekly_goals | user, first week it applies to, calorie and macro targets |
| weights | user, date, weight |

- A log entry stores its own copy of the name and numbers. That is what keeps past days from changing.
- A log entry's date is the user's calendar date, not a timestamp, so late-night meals land on the right day.
- The server checks all input: no negative amounts, no missing names, sensible upper limits.

## Tests that must exist

- Weekly target math: over, under, unlogged days, the 20% limit, Monday and Sunday.
- User A cannot read, edit or delete anything belonging to user B.
- Guest data moves into an account completely, or stays with the guest. It is never lost or mixed.
- Editing a custom meal leaves past entries unchanged.
- Copying a day adds and does not replace.
- One full browser journey: sign up, search, log a food, see the total change.

## Everything the user asked for, and where it is built

| Feature | Step |
|---|---|
| Login, and use without a login | 2, done |
| Weight in pounds | 2, done |
| Food search and daily log | 3, done |
| Daily bar with protein, fat and carbs in grams; weekly bar beside it | 4 |
| Water bar in liters, toward an amount they pick | 4 |
| Goals section, weekly goal, pie chart | 4 |
| Food pictures they can change, meal pictures, clickable Add food | 4 |
| Four styles with a switch; animations on every scroll | 4 |
| Custom foods and meals | 5, built |
| Repeat meals: log again, copy a day | 6, built |
| More detail further down: last 84 days, streak, most eaten, monthly averages | 7, built |
| What still fits, flexible week, type a meal, real calorie burn | 8, built |
| Online and installable on a phone, only when they say so | 9 |

## Build order

1. Project setup and database
2. Accounts, login and guest mode
3. Food search and daily log
4. Your design (moved up on 2026-12-22, so later features are built in your style)
   Includes the goals, water and progress bars, because the front page needs them.
5. Custom foods and meals
6. Repeat meals
7. History charts and the detailed sections, including day art
8. What fits, flexible week, type a meal, and your real calorie burn (last, because it needs weeks of data)
9. Putting it online, when you say so

New features can be added at any point. Before going online: confirm login rate limiting works, and stop database errors from writing session tokens and password hashes to the server log.

Each step ends with working software, passing tests, an explanation, and your chance to change things.

## Folder location

The project lives in `C:\Users\Irfan\Calorie Tracker`, outside OneDrive, because syncing a web project's tool files and live database can lock or damage them. GitHub will be the backup.

## Left to the builder

File layout, component structure, exact page addresses, chart library, and the wording of messages.

## Text and links (chosen 2026-12-22)

Text is Inter Tight, semibold or bolder everywhere. Nothing is underlined, not even on hover: links are bubbles or plain bold text. Sign up and Log in are solid bubbles in the top bar. The style switch is four circles without names; the names are kept for screen readers and on hover. The warning that a guest's data is only in this browser was removed on request.
