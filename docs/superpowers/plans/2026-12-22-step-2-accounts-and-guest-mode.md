# Step 2: Accounts, Login and Guest Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Anyone can use the site without logging in, and can later sign up or log in without losing what they saved.

**Architecture:** Better Auth stores users, sessions and hashed passwords in our database. A guest is a normal user row marked `isAnonymous`, created on the first save. When a guest signs up or logs in, Better Auth calls our `moveGuestData`, then deletes the guest user.

**Tech Stack:** Adds Better Auth 1.7.31 to Next.js 16.5, Drizzle 0.45, PGlite 0.6, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-22-calorie-tracker-design.md`

## A small feature pulled forward

Guest mode can't be proved without something for a guest to save. This step therefore adds the smallest item in the spec, **daily body weight**: one number per day, in pounds. Charts for it still come in step 6.

## Global Constraints

- Everything in the step 1 plan's Global Constraints still applies, except that Git is now in use.
- Work on a branch named `accounts-and-guest-mode`, one commit per task. Merge and upload when the user agrees.
- Passwords: 8 characters minimum (the library's default). Never log or display one.
- Sessions last 90 days (`expiresIn`), because the default 7 days would lose a guest's data after a week away.
- `BETTER_AUTH_SECRET` lives only in `.env.local`. Never print it, commit it or show it in chat.
- Every table holding a user's data has `userId` with `onDelete: "restrict"`, never `cascade`. If a table is ever missed in `moveGuestData`, the guest user then can't be deleted and the data survives.
- Every read or write of user data takes the user id from the session on the server, never from the browser.
- Plain look only.

## What was checked in Better Auth 1.7.31

Tried against the real library on 2026-12-22, using its in-memory storage:

- If `onLinkAccount` throws, the response is a 500 with no login cookie, the guest stays signed in, and the guest user is kept. The new account does already exist, so the person finishes by logging in.
- After a successful move the guest user is deleted.
- A wrong password leaves the guest untouched. Email matching ignores upper and lower case. A browser cannot set `isAnonymous` itself.
- Login attempts are rate-limited only through `/api/auth`, and by default only in production. Login and sign-up therefore use that address, not server actions.

## Review Focus

1. A guest and their account both have a weight for the same day: the account's number stays, as the spec promises. (Task 2)
2. The move fails halfway: all of it is undone and the guest keeps everything. (Task 2)
3. A future table is added but forgotten in the move: a test fails. (Task 2)
4. The visitor's date differs from the server's: the weight is saved under the visitor's date. (Task 3)
5. The save button is clicked twice quickly by a new visitor: one guest is created, not two. (Task 3)

## File Structure

| File | Responsibility |
|---|---|
| `src/db/schema.ts` | Adds login tables and `weights` |
| `src/auth/auth.ts` | Better Auth settings |
| `src/auth/move-guest-data.ts` | Moves a guest's rows into an account |
| `src/auth/current-user.ts` | Who is making this request |
| `src/auth/client.ts` | Browser side of Better Auth |
| `src/app/api/auth/[...all]/route.ts` | Better Auth's web address |
| `src/weights/weights.ts` | Check, save and list weights |
| `src/weights/actions.ts`, `src/weights/weight-form.tsx` | The weight form |
| `src/app/login/page.tsx`, `src/app/signup/page.tsx`, `src/auth/auth-form.tsx` | Login and sign-up pages sharing one form |
| `src/auth/account-bar.tsx` | "Save your data" link, or name and Log out |

---

### Task 1: Accounts and sessions

**Files:** Create `src/auth/auth.ts`, `src/app/api/auth/[...all]/route.ts`, `.env.example`, a new file in `drizzle/`. Modify `src/db/schema.ts`, `.gitignore`, `package.json`, `README.md`. Test `src/auth/auth.test.ts`.

**Interfaces:**
- Consumes: `createDb`, `getDb`, `type Db` from `@/db/client`.
- Produces: tables `session`, `account`, `verification`, and `user.isAnonymous`; `createAuth(db: Db)`; `getAuth()`, the app's shared instance.

- [ ] **Step 1: Install and set the secret**

Create the branch. Run `npm install better-auth@1.7.31`. Commit a `.env.example` with `BETTER_AUTH_SECRET=` and `BETTER_AUTH_URL=http://localhost:3000`, and add `!.env.example` to `.gitignore`. Generate `.env.local` with a random 32-byte secret using Node's `crypto`, writing straight to the file. Add the same command to the README. Confirm `git check-ignore .env.local` prints the file.

- [ ] **Step 2: Write the failing tests**

A helper `post(auth, path, body, cookie?)` sends a `Request` to `auth.handler`, with `origin: http://localhost:3000`. Each test uses `createAuth(await createDb())`.

```ts
test("signing up logs you in", ...)            // 200; getSession with the cookie returns the email
test("the password is not stored as text", ...) // no account row contains "password123"
test("the login cookie is hidden from page scripts", ...) // set-cookie contains HttpOnly and SameSite=Lax
test("a wrong password is refused", ...)       // 401, no set-cookie
test("the same email cannot sign up twice, in any letter case", ...) // 422, one user row
test("a password under 8 characters is refused", ...) // 400, no user row
test("logging out ends the session", ...)      // the old cookie now gives a null session
test("the session lasts 90 days", ...)         // cookie Max-Age is 7776000
test("a request from another website is refused", ...) // origin https://evil.example with a cookie: 403
```

- [ ] **Step 3: Run them.** Expected: FAIL, `@/auth/auth` does not exist.

- [ ] **Step 4: Add the tables**

`user` gains `isAnonymous` boolean, default false. The others are below; `*` means required, and all ids are text primary keys.
- `session`: expiresAt*, token* unique, createdAt*, updatedAt*, ipAddress, userAgent, userId*
- `account`: accountId*, providerId*, userId*, accessToken, refreshToken, idToken, accessTokenExpiresAt, refreshTokenExpiresAt, scope, password, createdAt*, updatedAt*
- `verification`: identifier*, value*, expiresAt*, createdAt*, updatedAt*

`session.userId` and `account.userId` do cascade, because they mean nothing without their user. Run `npm run db:generate` and explain the SQL to the user.

- [ ] **Step 5: Implement `createAuth(db)` and `getAuth()`**

Email and password on; Drizzle adapter with provider `pg`, our schema, and `transaction: true`, so a half-finished sign-up can't leave an account nobody can log in to; `expiresIn` 7776000; trusted origins `http://localhost:3000` and `http://127.0.0.1:3000`; telemetry off; `nextCookies()` last in the plugin list. The route passes GET and POST to `(await getAuth()).handler`. It must not open the database during a build.

- [ ] **Step 6: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass, and `.data/` is not opened by the build.

- [ ] **Step 7: Commit** as `Add accounts and login sessions`.

---

### Task 2: Guests, and moving their data

**Files:** Create `src/auth/move-guest-data.ts`, `src/weights/weights.ts`, a new file in `drizzle/`. Modify `src/db/schema.ts`, `src/auth/auth.ts`. Test `src/auth/guest.test.ts`, `src/weights/weights.test.ts`.

**Interfaces:**
- Consumes: `createAuth(db)`.
- Produces: table `weights` (`userId`, `date`, `pounds`; primary key is userId plus date); `parseWeight(input: { date: unknown; pounds: unknown }): { date: string; pounds: number } | null`; `saveWeight(db, userId, weight): Promise<void>`; `listWeights(db, userId): Promise<{ date: string; pounds: number }[]>`, newest first, at most 7; `moveGuestData(db, guestId, accountId): Promise<void>`.

- [ ] **Step 1: Write the failing weight tests**

```ts
test("saving the same day again replaces that day", ...)      // 180 then 179.5 gives one row, 179.5
test("a user never sees another user's weights", ...)
test.each(["", "abc", "0", "-5", "1501", "NaN"])("refuses %s pounds", ...)     // null
test.each(["", "2026-02-30", "12/22/2026"])("refuses the date %s", ...)       // null
test("accepts 0.1 steps", ...)                                // "179.5" gives 179.5
```

- [ ] **Step 2: Write the failing guest tests**

```ts
test("signing up moves a guest's weights into the account", ...)  // rows now under the account; guest user gone
test("logging in adds a guest's weights to the account", ...)     // account days and guest days both present
test("the account's number wins when both have the same day", ...) // account 180, guest 175: 180 stays, one row
test("a wrong password leaves the guest's data alone", ...)
test("if the move fails, the guest keeps everything", ...)
// Make the move fail partway with a database trigger that rejects one of two rows.
// Expect: 500, no set-cookie, both rows still the guest's, old cookie still works.
// Then drop the trigger and log in: both rows are in the account.
test("every table that belongs to a user is covered by the move", ...)
// Read all foreign keys to "user" from information_schema, minus session and account.
// Give a guest one row in each table listed in the test. Fail if a table is missing from that list.
```

- [ ] **Step 3: Run them.** Expected: FAIL, the modules do not exist.

- [ ] **Step 4: Add `weights`**

`date` is a calendar date read as a string; `pounds` is `numeric(5,1)` read as a number. `userId` uses `onDelete: "restrict"`. Generate the migration.

- [ ] **Step 5: Implement the weight functions**

`parseWeight` rounds to one decimal, accepts 0.1 to 1500 pounds, and only real calendar dates written `YYYY-MM-DD`. `saveWeight` is a single insert that updates on conflict.

- [ ] **Step 6: Implement `moveGuestData` and turn guests on**

One transaction: copy the guest's rows to the account, skipping days the account already has, then delete the guest's rows. Add `anonymous({ onLinkAccount })` before `nextCookies()`. Let errors through; catching one would let the library delete the guest.

- [ ] **Step 7: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass. A test that hangs points to the move running inside the library's own transaction, because PGlite has one connection.

- [ ] **Step 8: Commit** as `Add guest mode and move guest data into accounts`.

---

### Task 3: The tracker page works for everyone

**Files:** Create `src/auth/current-user.ts`, `src/weights/actions.ts`, `src/weights/weight-form.tsx`. Modify `src/app/page.tsx`. Test `src/weights/actions.test.ts`, `src/app/page.test.tsx`.

**Interfaces:**
- Consumes: `getAuth()`, `parseWeight`, `saveWeight`, `listWeights`.
- Produces: `getCurrentUser(): Promise<{ id: string; name: string; isGuest: boolean } | null>`; `saveWeightAction(previous, formData): Promise<{ error?: string }>`.

- [ ] **Step 1: Write the failing action tests** (`next/headers` is mocked with a real cookie store object)

```ts
test("a new visitor's first save creates one guest and keeps the weight", ...)
test("a guest's second save uses the same guest", ...)
test("a logged-in user's save goes to their account", ...)
test("a bad number shows an error and creates no guest", ...) // "Enter a weight between 0.1 and 1500 pounds."
test("the visitor's own date is used", ...)                   // form date 2026-12-21 is stored as 2026-12-21
test("a user id sent in the form is ignored", ...)
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Implement**

`getCurrentUser` reads the session with refresh turned off, since a page can't update the cookie. `saveWeightAction` reads it with refresh on, so each save can extend the 90 days. It checks the input first, creates a guest only if there is no session, saves, then refreshes the page data.

`WeightForm` takes the date from the browser's own clock when submitted, shows errors next to the field with a proper label, and disables the button while saving.

`Home` keeps the heading, shows the form, and lists the last 7 weights inside `<Suspense>`. With none it says "No weights yet."

- [ ] **Step 4: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass.

- [ ] **Step 5: Commit** as `Let anyone log their weight without an account`.

---

### Task 4: Sign-up, login and log out pages

**Files:** Create `src/auth/client.ts`, `src/auth/auth-form.tsx`, `src/auth/account-bar.tsx`, `src/app/login/page.tsx`, `src/app/signup/page.tsx`. Modify `src/app/page.tsx`, `README.md`. Test `src/auth/auth-form.test.tsx`.

**Interfaces:**
- Consumes: `getCurrentUser()`.
- Produces: `errorMessage(code: string | undefined): string`; `/login`; `/signup`.

- [ ] **Step 1: Write the failing test for messages**

| Code | Message |
|---|---|
| `INVALID_EMAIL_OR_PASSWORD` | Wrong email or password. |
| `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` | That email already has an account. Log in instead. |
| `PASSWORD_TOO_SHORT` | Use at least 8 characters. |
| anything else | Something went wrong. Nothing you saved was lost. Try logging in. |

- [ ] **Step 2: Run it.** Expected: FAIL.

- [ ] **Step 3: Implement**

One `AuthForm` with `mode: "login" | "signup"`; sign-up also asks for a name. Fields have labels and the right `autocomplete` values, so password managers work. Errors are announced to screen readers. Success goes to `/`. The two pages link to each other, and an already logged-in user is sent to `/`.

`AccountBar` shows guests and new visitors **Save your data with an account** and **Log in**. Guests also see "Your data is only in this browser. Clearing cookies will lose it." Account holders see their name and **Log out**. Guests get no Log out button, because it would cut them off from their data.

- [ ] **Step 4: Run `npm test`, `npm run lint` and `npm run build` at the same time.** Expected: all pass.

- [ ] **Step 5: Check it for real in the browser pane**

With a made-up test account:
1. Save a weight without logging in, double-clicking the button. Exactly one guest session is created.
2. Refresh: it is still there.
3. Sign up: it is now in the account.
4. Log out: the page is empty.
5. Save a different day as a new guest, then log in: both days show.
6. Restart the site: still logged in.
7. Try a wrong password, and use every page by keyboard only.

Then ask the user whether to clear the test data. Stop the site and delete `.data/` only on their yes.

- [ ] **Step 6: Commit** as `Add sign-up, login and log out pages`.

## Not in this step

Password reset, Google sign-in, profile pages, guest clean-up, weight charts and visual design. Rate limiting is on by default in production, but must be confirmed when the site goes online.
