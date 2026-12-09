import Database from "better-sqlite3";
import { betterAuth, type BetterAuthOptions } from "better-auth";

import { env } from "./env";

const db = new Database(env.database);

/**
 * Better Auth runs on the server and owns the whole OAuth flow:
 * - it creates `state` and a PKCE `code_challenge` (S256)
 * - it validates them on /api/auth/callback/google
 * - it exchanges the code and sets the session cookie
 *
 * The frontend only calls `authClient.signIn.social()`.
 */
export const authConfig = {
  baseURL: env.url,
  secret: env.secret,
  database: db,
  trustedOrigins: [env.webOrigin],
  onAPIError: {
    // Send OAuth errors back to the SPA instead of Better Auth's default page.
    errorURL: "/login",
  },
  socialProviders: {
    google: {
      clientId: env.googleId,
      clientSecret: env.googleSecret,
      prompt: "select_account",
    },
  },
} satisfies BetterAuthOptions;

export const auth = betterAuth(authConfig);
