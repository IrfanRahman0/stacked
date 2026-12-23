# Stacked

A calorie and macro tracker that draws your day as a food: every meal adds a layer to a burger, a slice to a pizza, or one of eight others.

**[Try it live](https://stacked-weld.vercel.app)**. No account needed.

![The front page on a computer, with the day drawn as a box of sushi](docs/screenshots/desktop.png)

<p>
  <img src="docs/screenshots/day.png" width="300" alt="The front page on a phone, with the day drawn as a burger">
  <img src="docs/screenshots/history.png" width="300" alt="The last 84 days on a phone, one shape for each day">
</p>

The food in these pictures is made up.

## What it does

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

## How it works

Built with Next.js, React, TypeScript, PostgreSQL, Drizzle and Better Auth. It runs on Vercel, with its database on Neon.

- **Guests first.** The first save quietly makes a guest account. Signing up moves everything into the new account in one transaction, so nothing is lost halfway (`src/auth/move-guest-data.ts`).
- **Private by default.** Every query names the user it belongs to, and the tests check that people can't read or change each other's data.
- **Nothing from the browser is trusted.** The server checks every value before saving it, and limits logins, food searches and new guests.
- **One set of queries, two databases.** It uses PGlite, a PostgreSQL that runs inside the app, on a developer's computer, and hosted PostgreSQL online.
- **Tested the way it is used.** Over 300 unit and integration tests, and browser tests at phone size. They also check text contrast in every color style.
- **Released on every push.** Vercel updates the tables, builds, and only then switches over. If a step fails, the old version stays up.

## How it was made

I came up with the product, chose the features, directed the design and tested it on my own phone. Claude Code, an AI coding assistant, wrote the code under my direction. The plans we worked from are in `docs/superpowers/`.

## Run it

```
npm install
npm run setup
npm run dev
```

`npm run setup` creates `.env.local` with a random secret that signs login cookies. Keep that file private.

Food search needs a free [USDA key](https://fdc.nal.usda.gov/api-key-signup.html). Add it to `.env.local` as `USDA_API_KEY=your-key`.

Open http://localhost:3000. This copy is only reachable from your own computer.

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
