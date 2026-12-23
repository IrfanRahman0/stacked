# Stacked

A calorie and macro tracker that draws your day as a food: every meal adds a layer to a burger, a slice to a pizza, or one of eight others.

- Works without an account. Signing up moves everything a guest saved into the account.
- Food search from the USDA database, logged to breakfast, lunch, dinner or snacks.
- Daily, weekly and water bars, goals, a pie of protein, carbs and fat, and a weight line.
- Four color styles, each checked by a test for readable contrast.
- Animations that play on every scroll, and stop for people who ask their device for less motion.
- Your own foods, and whole meals saved from the log, ready to add again.
- Log a past meal or a whole past day again with one press, or pick from your recent foods.
- Type a whole meal, like “2 eggs and a banana”, and check what was found before saving.
- Foods you already eat that still fit today, and a week that adapts after a high day.
- An estimate of what you really burn, from your food and how your weight changes.
- The last 84 days as a poster of shapes, with your streak, most eaten foods and monthly averages.

Built with Next.js, TypeScript, PostgreSQL, Drizzle and Better Auth.

## Run it

```
npm install
npm run setup
npm run dev
```

`npm run setup` creates `.env.local` with a random secret that signs login cookies. Keep that file private.

Food search needs a free [USDA key](https://fdc.nal.usda.gov/api-key-signup.html). Add it to `.env.local` as `USDA_API_KEY=your-key`.

Open http://localhost:3000. The site is only reachable from this computer.

## Check it

```
npm test
npm run test:browser
npm run lint
npm run build
```

`npm run test:browser` needs Google Chrome installed.

`/api/health` reports whether the database is working.

## Database

PostgreSQL runs inside the app through PGlite, and its data lives in `.data/`. Deleting that folder deletes everything you have logged.

To change a table, edit `src/db/schema.ts`, run `npm run db:generate`, and restart the app. The change is applied when the database is next used.

Never run two copies of the app at once. They would share the database folder and could corrupt it.

## Online

With `DATABASE_URL` set, the site uses that PostgreSQL database instead of PGlite. Vercel runs `npm run db:migrate` before each release (see `vercel.json`), so the site itself never changes the online tables. It needs `DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` and `USDA_API_KEY`; the two `GOOGLE_` and two `GMAIL_` values in `.env.example` are optional. Without them, Continue with Google and the password reset are not shown.

Logins, food searches and new guests are limited per network address (`src/auth/auth.ts` and `src/limits.ts`). `src/safe-log.ts` keeps what people enter out of the error logs.

## Change the look

Every color is in `src/look/styles.css`. How things move is in `src/look/motion.css`. The food drawings are in `src/food/pictures/`.
