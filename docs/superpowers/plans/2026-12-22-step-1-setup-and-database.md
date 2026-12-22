# Step 1: Project Setup and Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A website that runs on this PC, connected to a real database that keeps its data after a restart, with automated tests.

**Architecture:** One Next.js project holds the pages and the server code. Drizzle describes the database tables in TypeScript and generates migration files. PGlite runs PostgreSQL inside the app's own process and saves to a folder in the project.

**Tech Stack:** Next.js 16.5, React 19, TypeScript, Drizzle ORM 0.45, drizzle-kit 0.31, PGlite 0.6, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-22-calorie-tracker-design.md`

## Global Constraints

- Project folder: `C:\Users\Irfan\Calorie Tracker`. The path has a space, so quote it everywhere. The npm package name is `calorie-tracker`.
- Keep the TypeScript version that create-next-app picks. Do not upgrade it separately.
- Only one process may open the database folder at a time. Migrations therefore run inside the app at startup, never from a separate command.
- Database files (`.data/`) and `.env*` files are never committed.
- Git started 2026-12-22 at the user's request, after step 1 was built, so step 1 is one commit. GitHub repo is to be private.
- Private to this PC: the dev and start scripts listen on `127.0.0.1` only.
- Plain look only. Design is step 7.
- Explain each task to the user in plain language as it is done.
- Run independent checks (test, lint, build) at the same time.

## Review Focus

1. The database fails to open once: the next request tries again instead of staying broken until a restart. (Task 2)
2. Several requests arrive during startup: they share one database connection. (Task 2)
3. The app restarts: saved data is still there and migrations do not fail on the second run. (Task 2)
4. The database folder does not exist yet, or its path contains a space: it is created. (Task 2)
5. The database is down: the health check says so without exposing error details. (Task 3)

## File Structure

| File | Responsibility |
|---|---|
| `src/app/layout.tsx`, `src/app/page.tsx` | Page shell and home page |
| `src/app/api/health/route.ts` | Reports whether the database works |
| `src/db/schema.ts` | Table definitions |
| `src/db/client.ts` | Opens the database and runs migrations |
| `drizzle/` | Generated migration files, committed |
| `drizzle.config.ts`, `vitest.config.mts` | Tool settings |
| `README.md` | What this is and how to run it |

---

### Task 1: A running website with a test setup

**Files:**
- Create: the create-next-app files, `vitest.config.mts`
- Modify: `src/app/layout.tsx`, `src/app/page.tsx`, `.gitignore`, `package.json`, `README.md`
- Test: `src/app/page.test.tsx`

**Interfaces:**
- Produces: `npm run dev`, `npm test` (runs `vitest run`), `npm run lint`, `npm run build`; the `@/` import alias for `src/`.

- [ ] **Step 1: Generate the project**

create-next-app rejects a folder name with spaces and capitals, so generate it in the session scratchpad and copy the contents in, keeping the existing `docs/`:

```bash
npx create-next-app@16.5.3 calorie-tracker --ts --eslint --app --src-dir --tailwind --import-alias "@/*" --use-npm --skip-install --disable-git --yes
```

- [ ] **Step 2: Install packages in the project folder**

Run `npm install`, then `npm install -D vitest@5`. Add the script `"test": "vitest run"`. `vitest.config.mts` uses the `node` environment, automatic JSX, and maps `@` to `src`.

- [ ] **Step 3: Write the failing test**

```tsx
test("home page shows the app name", () => {
  expect(renderToStaticMarkup(<Home />)).toContain("<h1>Calorie Tracker</h1>");
});
```

- [ ] **Step 4: Run `npm test`.** Expected: FAIL, the generated page has no such heading.

- [ ] **Step 5: Replace the generated home page**

`Home()` returns a `<main>` holding `<h1>Calorie Tracker</h1>` and nothing else. Set the page title in `layout.tsx` to `Calorie Tracker`. Delete the sample images in `public/` that nothing uses any more.

- [ ] **Step 6: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass.

- [ ] **Step 7: Set up Git and commit**

Add `/.data/` to `.gitignore` and confirm `.env*` is already there. Replace the README with the project name, one sentence on what it is, and the `npm install`, `npm run dev` and `npm test` commands. Run `git init -b main`. This PC has no Git name or email set, so ask the user for them and set them for this repository only. Check `git status` for unwanted files, then commit as `Set up Next.js project with tests`.

---

### Task 2: The database

**Files:**
- Create: `src/db/schema.ts`, `src/db/client.ts`, `drizzle.config.ts`, `drizzle/` (generated)
- Modify: `next.config.ts`, `package.json`, `README.md`
- Test: `src/db/client.test.ts`

**Interfaces:**
- Produces: `user` table from `@/db/schema`; `type Db`; `createDb(dataDir?: string): Promise<Db>` (no folder means a temporary in-memory database, used by tests); `getDb(): Promise<Db>` (the app's shared connection). `db.$client.close()` closes it.

- [ ] **Step 1: Install**

`npm install drizzle-orm@0.45 @electric-sql/pglite@0.6` and `npm install -D drizzle-kit@0.31`. Add the script `"db:generate": "drizzle-kit generate"`. Add `serverExternalPackages: ["@electric-sql/pglite"]` to `next.config.ts`.

- [ ] **Step 2: Write the failing tests**

```ts
const ada = { id: "u1", name: "Ada", email: "ada@example.com" };

test("saves and reads a user", async () => {
  const db = await createDb();
  await db.insert(user).values(ada);
  expect(await db.select().from(user)).toMatchObject([{ ...ada, emailVerified: false }]);
});

test("rejects a second user with the same email", async () => {
  const db = await createDb();
  await db.insert(user).values(ada);
  await expect(db.insert(user).values({ ...ada, id: "u2" })).rejects.toThrow();
});

test("keeps data after a restart, in a new folder with a space in its path", async () => {
  // dir = a fresh temp folder + "/my data/pglite", which does not exist yet
  const first = await createDb(dir);
  await first.insert(user).values(ada);
  await first.$client.close();
  const second = await createDb(dir);
  expect(await second.select().from(user)).toHaveLength(1);
  await second.$client.close();
});

test("simultaneous callers share one connection", async () => {
  const [a, b] = await Promise.all([getDb(), getDb()]);
  expect(a).toBe(b);
});

test("a failed open is retried on the next call", async () => {
  // PGLITE_DIR points at a path whose parent is a file, so opening fails
  await expect(getDb()).rejects.toThrow();
  // PGLITE_DIR now points at a valid temp folder
  await expect(getDb()).resolves.toBeDefined();
});
```

The `getDb` tests set `PGLITE_DIR` to a temp folder and clear the shared connection before each test. No test may touch `.data/`.

- [ ] **Step 3: Run `npm test`.** Expected: FAIL, `@/db/client` does not exist.

- [ ] **Step 4: Define `user` in `src/db/schema.ts`**

Columns match what Better Auth needs in step 2: `id` text primary key; `name` text; `email` text, unique; `emailVerified` boolean, default false; `image` text, optional; `createdAt` and `updatedAt` timestamps, default now. All required except `image`.

- [ ] **Step 5: Generate the migration**

`drizzle.config.ts`: dialect `postgresql`, schema `./src/db/schema.ts`, out `./drizzle`. Run `npm run db:generate`. Expected: one SQL file in `drizzle/` that creates `user`. Read it and explain it to the user.

- [ ] **Step 6: Implement `createDb` and `getDb` in `src/db/client.ts`**

`createDb` makes the folder if needed, opens PGlite, runs the migrations in `drizzle/`, and returns the Drizzle database. If a migration fails, it closes PGlite and rethrows. `getDb` uses `PGLITE_DIR`, or `.data/pglite` when that is not set. It stores the pending promise on `globalThis`, because development reloads would otherwise open the folder twice, and clears it if opening fails.

- [ ] **Step 7: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass, and the build does not create `.data/`.

- [ ] **Step 8: Commit**

Add a README section: where the data lives, how to change a table (`edit schema.ts`, then `npm run db:generate`, then restart), and never to run two copies of the app at once. Commit as `Add PostgreSQL database with migrations`.

---

### Task 3: Prove the website and database work together

**Files:**
- Create: `src/app/api/health/route.ts`
- Test: `src/app/api/health/route.test.ts`

**Interfaces:**
- Consumes: `getDb()` from `@/db/client`.
- Produces: `GET /api/health`, also used later to check the online version.

- [ ] **Step 1: Write the failing tests** (`getDb` is mocked)

```ts
test("reports ok when the database answers", async () => {
  vi.mocked(getDb).mockResolvedValue(await createDb());
  const res = await GET();
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ status: "ok" });
});

test("reports an error without details when the database is down", async () => {
  vi.mocked(getDb).mockRejectedValue(new Error("secret path"));
  const res = await GET();
  expect(res.status).toBe(503);
  expect(await res.json()).toEqual({ status: "error" });
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, the route does not exist.

- [ ] **Step 3: Implement `GET(): Promise<Response>`**

Runs `select 1`. Logs the real error on the server only. Starts with `await connection()` so the build never runs it (`force-dynamic` is not supported with this version's Cache Components).

- [ ] **Step 4: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass.

- [ ] **Step 5: Check it for real**

Start `npm run dev`. The home page shows the heading and `/api/health` returns `{"status":"ok"}`. Stop the server, start it again, and confirm the health check still returns ok using the same `.data/` folder. Show the user the page.

- [ ] **Step 6: Commit** as `Add health check endpoint`.

## Not in this step

Login and the remaining tables arrive with the features that use them. GitHub Actions arrives when the project is on GitHub, and Playwright with the first full user journey in step 3.
