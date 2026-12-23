# Step 9: Go Online Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stacked runs at a public address, anyone can make an account in a few seconds, and it opens from a phone's home screen like an app.

**Architecture:** The same code runs in both places. With `DATABASE_URL` set it uses hosted PostgreSQL through `pg`; without it, PGlite on this PC as today. Vercel builds and runs the site from the private GitHub repository, and Neon stores the data. Database changes run once per release, during the build, never while someone is visiting.

**Tech Stack:** New packages: `pg` and `@types/pg` (standard PostgreSQL driver), `@vercel/functions` (closes idle connections; Vercel and Neon both recommend this pair).

**Spec:** `docs/superpowers/specs/2026-12-22-calorie-tracker-design.md`, "Build order" 9 and the notes on what must be done before going online.

## Global Constraints

- The constraints of steps 1 to 8 still apply. Branch: `go-online`, one commit per task, tests first. Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- Sign-up is open to everyone, and using the site as a guest stays possible (owner, 2026-12-23).
- The owner creates every hosting account and types every password, key and connection string. They are never pasted in chat, committed, or printed by a script.
- Nothing goes online, and no real data moves, without a separate yes at that moment.
- The site on this PC keeps working without internet hosting, with its data untouched.

## Decisions

- **Vercel Hobby and Neon Free.** Both cost $0 and stop when a limit is reached instead of billing. Checked 2026-12-23: Vercel allows 1 million function calls and 100 GB a month, for personal, non-commercial use only. Neon allows 1 GB of storage and 100 compute-hours a month, and sleeps after 5 quiet minutes. **Cost:** the first visit after a quiet spell is slower, and charging money for Stacked would need a paid plan.
- **"Continue with Google" beside email and password.** It is the easiest sign-up, and there is no password to forget. It needs a free Google Cloud project, so it is its own task and the launch does not wait for it.
- **Password reset by email, through a free Gmail account made for Stacked** (asked for by the owner on 2026-12-23). It needs no domain. The link works once, for an hour, and logs out everyone who used the old password. **Cost:** a Gmail account sends about 500 emails a day, and some may land in spam. Without the two `GMAIL_` values, the reset is not offered and the sign-up form says so.
- **A Google login never joins an existing password account by itself.** Better Auth's default. Otherwise someone could register another person's email first and wait for them.
- **Limits are per network address and stored in the database,** because Vercel runs several copies of the site that share no memory. The address comes from `x-forwarded-for`, which Vercel overwrites, so visitors cannot fake it.
- **Changed while building:** 30 new guests an hour instead of 10, because a school or phone network can share one address. The phone keeps the page clear of the notch by itself, so no safe-area code. The privacy page holds the delete button.
- **Left out:** working offline, notifications, a custom domain, clearing out abandoned guests (1 GB holds years of them; revisit at 500 MB), app stores.

## Review Focus

1. A database error online: no password hash, login token or health data in the log. (Task 2)
2. One person hammering the login, the search or guest creation: they are slowed down, others are not. (Task 3)
3. A guest continues with Google: everything they saved moves to the account. (Task 5)
4. Two people using the site at once never see each other's data, on real PostgreSQL as well as PGlite. (Task 1)
5. A release whose database change fails: the old version stays online. (Task 1)

---

### Task 1: Run on hosted PostgreSQL

**Files:** Modify `src/db/client.ts`, `src/db/test-db.ts`, `package.json`, `.github/workflows/test.yml`, `.env.example`. Create `scripts/migrate.mjs`, `vercel.json`.

**Interfaces:** Produces `getDb(): Promise<Db>` unchanged for every caller; `npm run db:migrate`.

- [ ] Write a failing test in `src/db/get-db.test.ts`: with `DATABASE_URL` set, `getDb()` opens a `pg` pool (`max: 5`) and never creates `.data/`; without it, PGlite as now.
- [ ] Make `getDb` choose. Load each driver with `import()` so the online site never loads PGlite. Call `attachDatabasePool(pool)`. Do not migrate on the online path.
- [ ] `scripts/migrate.mjs`: reads `DATABASE_URL`, runs the `drizzle/` migrations, exits 1 on failure without printing the address.
- [ ] `vercel.json` build command: migrate only when `VERCEL_ENV` is `production`, then `next build`. A failed migration fails the build, and Vercel keeps the old version online.
- [ ] `testDb()` uses `TEST_DATABASE_URL` when set. GitHub Actions gets a second job that runs `npm test` against a PostgreSQL 18 service, in parallel with the present one. Files run one at a time there, as they share a database.
- [ ] Run: `npm test`, `npm run lint`, `npm run test:browser`. Expected: all pass, and both GitHub jobs are green after the push.
- [ ] Commit.

### Task 2: Keep private data out of the logs

**Files:** Create `src/instrumentation.ts`, `src/safe-log.ts`, `src/safe-log.test.ts`.

**Interfaces:** Produces `withoutValues(text: string): string`.

- [ ] Failing test: a Drizzle error for a `session` query, with a token in its values, comes out as `Failed query: … params: (hidden)`, including inside `cause` and `stack`.
- [ ] `register()` in `src/instrumentation.ts` wraps `console.error` so every error passes through it.
- [ ] Browser test on the built site: point it at a table that is missing, load a page, and check the server's output holds no parameter values.
- [ ] Commit.

### Task 3: Limits

**Files:** Modify `src/db/schema.ts`, `src/auth/auth.ts`, `src/auth/user-for-save.ts`, `src/auth/error-message.ts`, `src/food/search-results.tsx`, `src/food/meal-results.tsx`. Create migration `0006`, `src/limits.ts`, `src/limits.test.ts`.

**Interfaces:** Produces `allow(db: Db, what: "search" | "guest", address: string): Promise<boolean>`.

- [ ] Better Auth: `rateLimit: { enabled: true, storage: "database" }`, with its `rateLimit` table. Log in and sign up: 5 tries a minute per address.
- [ ] Failing tests for `allow`: 60 food searches an hour and 10 new guests an hour per address; the next one is refused; another address is not affected; it opens again after the hour; 20 calls at the same moment count as 20.
- [ ] One `insert … on conflict do update … returning` statement, so simultaneous calls cannot slip through. Reuses the `rateLimit` table with its own key prefix.
- [ ] Each food in a typed meal counts as one search, because each one asks USDA (1,000 requests an hour for the whole site, two per search).
- [ ] Messages: "Too many tries. Wait a minute, then try again." and "That's a lot of searches. Try again in an hour. Your saved and recent foods still work."
- [ ] Commit.

### Task 4: Ready for strangers

**Files:** Create `src/app/privacy/page.tsx`, `src/auth/delete-account.ts` and its test, `src/auth/delete-account-button.tsx`. Modify `src/app/layout.tsx`, `src/auth/auth-form.tsx`, `src/auth/auth.ts`, `next.config.ts`.

**Interfaces:** Produces `deleteAccount(db: Db, userId: string): Promise<void>`.

- [ ] Failing test: `deleteAccount` removes every row of that user in every table, in one transaction, and nothing of anyone else's.
- [ ] "Delete my account" asks once more before doing it. Guests get it too.
- [ ] `/privacy`, in plain words: what is saved (name, email, food, weight, water), where, that nobody else sees it, that searches go to USDA without the person's name, and how to delete it all.
- [ ] Sign-up form: "There's no password reset yet, so keep your password somewhere safe."
- [ ] Security headers: no framing by other sites, `nosniff`, a strict referrer policy.
- [ ] Commit.

### Task 5: Continue with Google

**Files:** Modify `src/auth/auth.ts`, `src/auth/auth-form.tsx`, `.env.example`. Test: `src/auth/auth.test.ts`, `src/auth/guest.test.ts`.

- [ ] The button shows only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set, so the site works without them.
- [ ] Failing tests against a stand-in for Google: a new person gets an account; a guest's data moves; an email that already has a password account is refused with "You already have an account with this email. Log in with your password."
- [ ] Commit.

### Task 6: Opens like an app

**Files:** Create `src/app/manifest.ts`, `src/app/icon.tsx`, `src/app/apple-icon.tsx`. Modify `src/app/layout.tsx`. Test: `e2e/details.spec.ts`.

- [ ] Name "Stacked", full screen (`standalone`), opens at `/`, black background, icon drawn from the burger at 192, 512 and 180 px.
- [ ] Page edges respect the phone's notch and home bar (`viewport-fit: cover`, safe-area padding on the top bar and the bottom of the page).
- [ ] Browser test: the manifest loads, its icons load at their stated sizes, and the page still fits at 320 and 390 wide.
- [ ] Commit. Run every test, then review the whole branch against Review Focus.

### Task 7: Launch (together, only on the owner's yes)

- [ ] **Owner:** create a Neon account and a project; create a Vercel account with the same GitHub login and import `Calorie-Tracker`.
- [ ] **Owner, with each screen explained:** in Vercel, for Production only, enter `DATABASE_URL` (from Neon, the pooled one), `BETTER_AUTH_URL` (the site's address), `USDA_API_KEY`, and a new `BETTER_AUTH_SECRET` made by a command that copies it without showing it. Pick the Vercel region nearest the Neon one.
- [ ] Merge to `main` and upload. From then on every upload to `main` updates the live site.
- [ ] Check on the live site with a made-up account: sign up, log a food, log out, log in, search, the limits, delete the account. Check the log for private values and `/api/health`.
- [ ] **Owner:** create a Gmail account for Stacked, turn on 2-Step Verification, make an app password, and enter both values in Vercel. Then try a reset with a real email.
- [ ] **Owner, optional:** create the Google login and enter its two values. If Google refuses the free `vercel.app` address, leave the button off until there is a domain.
- [ ] **Owner:** open it on the phone, log in, then add it to the home screen. On an iPhone, log in again inside the app, since it does not share Safari's login.

### Task 8: Move the log from this PC (only on the owner's yes)

**Files:** Create `scripts/move-online.mjs` and its test.

- [ ] Failing test between two databases: every food, saved food, weight, water day and goal arrives under the online account; running it twice adds nothing twice; the PC's data is unchanged.
- [ ] It lists what it found on this PC (counts only), asks which user, asks for the online account's email, and copies in one transaction. It stops if that account already has food logged.
- [ ] Copy the `.data` folder first as a backup. Stop the local site before running it.
- [ ] Compare counts on both sides, then check the live page together.
