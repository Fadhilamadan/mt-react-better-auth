import { serve } from "@hono/node-server";
import { Hono } from "hono";

import { auth } from "./auth";
import { env } from "./env";

const app = new Hono();

app.get("/health", (c) => c.json({ ok: true }));

// Better Auth handles sign-in, callback, session, and sign-out.
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

serve({ fetch: app.fetch, port: env.port }, () => {
  console.log(`API: http://localhost:${env.port}`);
  console.log(`Google redirect URI: ${env.url}/api/auth/callback/google`);
});
