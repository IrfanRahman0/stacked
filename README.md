# Calorie Tracker

A calorie and macro tracker with weekly goals, repeat meals and custom meals. In progress.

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
