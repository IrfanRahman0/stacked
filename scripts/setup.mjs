import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

try {
  // "wx" refuses to overwrite: a new secret would log everyone out.
  writeFileSync(
    ".env.local",
    `BETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}\nBETTER_AUTH_URL=http://localhost:3000\n`,
    { flag: "wx" },
  );
  console.log("Created .env.local");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log(".env.local already exists, left unchanged");
}
