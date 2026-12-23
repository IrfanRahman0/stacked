import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins";
import { type Db, getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { allow } from "@/limits";
import { canEmail, sendEmail } from "./email";
import { googleLogin } from "./google";
import { moveGuestData } from "./move-guest-data";

const NINETY_DAYS = 60 * 60 * 24 * 90;

export function createAuth(db: Db) {
  const google = googleLogin();
  return betterAuth({
    // transaction: a sign-up that fails halfway leaves nothing behind.
    database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
    emailAndPassword: {
      enabled: true,
      // Whoever knew the old password is logged out everywhere.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: canEmail()
        ? async ({ user, url }) => {
            if (await allow(db, "reset", user.id))
              await sendEmail(
                user.email,
                "Set a new password for Stacked",
                `Open this link to set a new password. It works once, for one hour:\n\n${url}\n\nIf you didn't ask for this, you can ignore it. Your password stays the same.`,
              );
          }
        : undefined,
    },
    socialProviders: google ? { google } : {},
    // The default of 7 days would lose a guest's data after a week away.
    session: { expiresIn: NINETY_DAYS },
    trustedOrigins: ["http://localhost:3000", "http://127.0.0.1:3000"],
    // Otherwise the library skips this check in tests, hiding any mistake.
    advanced: { disableOriginCheck: false },
    // In the database, because online several copies of the site run at once.
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 5 },
        // Pages make guests themselves, in userIdForSave.
        "/sign-in/anonymous": { window: 3600, max: 10 },
      },
    },
    telemetry: { enabled: false },
    plugins: [
      anonymous({
        // moveGuestData deletes the guest itself, together with the move.
        disableDeleteAnonymousUser: true,
        // If this throws, the login is refused and the guest is kept, so never
        // catch errors here.
        onLinkAccount: ({ anonymousUser, newUser }) =>
          moveGuestData(db, anonymousUser.user.id, newUser.user.id),
      }),
      nextCookies(), // must stay last
    ],
  });
}

let shared: ReturnType<typeof createAuth> | undefined;

export async function getAuth() {
  return (shared ??= createAuth(await getDb()));
}
