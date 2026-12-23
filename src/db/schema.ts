import {
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// The next five tables belong to Better Auth, which decides their columns.
export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text(),
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text().primaryKey(),
  token: text().notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text().primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text(),
  password: text(), // hashed by Better Auth
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** How often an address did something lately. Also used by src/limits.ts. */
export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// Tables from here on hold what users save. Each one needs:
// - onDelete "restrict", so deleting a user can never silently delete their data
// - a line in moveGuestData, so guests keep it when they get an account

export const weights = pgTable(
  "weights",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    date: date({ mode: "string" }).notNull(), // the user's own calendar day
    pounds: numeric({ precision: 5, scale: 1, mode: "number" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const foodEntries = pgTable(
  "food_entries",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    date: date({ mode: "string" }).notNull(), // the user's own calendar day
    meal: text({ enum: ["breakfast", "lunch", "dinner", "snacks"] }).notNull(),
    // A copy of the food as it was when logged, so past days never change.
    name: text().notNull(),
    serving: text().notNull(),
    quantity: doublePrecision().notNull(),
    // For one serving. Multiply by quantity, so edits never drift by rounding.
    calories: doublePrecision().notNull(),
    protein: doublePrecision().notNull(),
    carbs: doublePrecision().notNull(),
    fat: doublePrecision().notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index().on(table.userId, table.date)],
);

/** Foods and meals people save for themselves. */
export const customFoods = pgTable(
  "custom_foods",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    name: text().notNull(),
    serving: text().notNull(),
    // For one serving
    calories: doublePrecision().notNull(),
    protein: doublePrecision().notNull(),
    carbs: doublePrecision().notNull(),
    fat: doublePrecision().notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index().on(table.userId)],
);

export const goals = pgTable(
  "goals",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    week: date({ mode: "string" }).notNull(), // the Monday these goals start
    calories: integer().notNull(), // a day
    waterMl: integer("water_ml").notNull(), // a day
    pounds: numeric({ precision: 5, scale: 1, mode: "number" }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.week] })],
);

export const water = pgTable(
  "water",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    date: date({ mode: "string" }).notNull(), // the user's own calendar day
    ml: integer().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);
