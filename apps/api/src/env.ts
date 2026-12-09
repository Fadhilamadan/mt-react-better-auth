import path from "node:path";
import { fileURLToPath } from "node:url";

import { config } from "dotenv";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
config({ path: path.join(root, ".env") });

const isTest = Boolean(process.env.VITEST) || process.env.NODE_ENV === "test";

function read(name: string, testValue: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isTest) return testValue;
  throw new Error(`Missing ${name}. Add it to .env (see .env.example).`);
}

export const env = {
  url: process.env.BETTER_AUTH_URL ?? "http://localhost:5173",
  secret: read("BETTER_AUTH_SECRET", "test-secret-test-secret-test-secret-1234"),
  googleId: read("GOOGLE_CLIENT_ID", "test-google-client-id"),
  googleSecret: read("GOOGLE_CLIENT_SECRET", "test-google-client-secret"),
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  database:
    process.env.DATABASE_PATH ??
    (isTest ? ":memory:" : path.join(root, "auth.sqlite")),
  port: Number(process.env.PORT ?? 3000),
};
