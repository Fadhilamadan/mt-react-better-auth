import { createHash } from "node:crypto";

import { getMigrations } from "better-auth/db/migration";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { auth, authConfig } from "./auth";

const BASE = "http://localhost:5173";
const CALLBACK = `${BASE}/api/auth/callback/google`;
const SESSION_COOKIE = "better-auth.session_token";

async function startGoogle() {
  const res = await auth.handler(
    new Request(`${BASE}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ provider: "google", callbackURL: "/" }),
    }),
  );

  expect(res.status).toBe(200);
  const body = (await res.json()) as { url: string };
  const cookies = res.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

  return { url: new URL(body.url), cookies };
}

function callback(query: string, cookie?: string) {
  return auth.handler(
    new Request(`${CALLBACK}?${query}`, {
      headers: { origin: BASE, ...(cookie ? { cookie } : {}) },
    }),
  );
}

function sessionCookie(res: Response) {
  return res.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("base64url");
}

function requestUrl(input: Parameters<typeof fetch>[0]) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

beforeAll(async () => {
  // The test database is in-memory, so apply the schema the CLI would create.
  const { runMigrations } = await getMigrations(authConfig);
  await runMigrations();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Better Auth Google OAuth", () => {
  it("puts state and PKCE S256 on the authorization URL", async () => {
    const { url } = await startGoogle();

    expect(url.searchParams.get("state")).toBeTruthy();
    expect(url.searchParams.get("code_challenge")).toBeTruthy();
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("redirect_uri")).toBe(CALLBACK);
  });

  it("rejects an attacker code with a forged state", async () => {
    const res = await callback("code=ATTACKER_CODE_CANARY&state=forged");

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("error=state_mismatch");
    expect(sessionCookie(res)).toBeUndefined();
  });

  it("rejects a real state that was not persisted in this browser", async () => {
    const { url } = await startGoogle();
    const state = url.searchParams.get("state")!;

    const res = await callback(
      `code=ATTACKER_CODE_CANARY&state=${encodeURIComponent(state)}`,
    );

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toContain("error=state_mismatch");
    expect(sessionCookie(res)).toBeUndefined();
  });

  it("binds the code exchange to the stored PKCE verifier", async () => {
    const { url, cookies } = await startGoogle();
    const state = url.searchParams.get("state")!;
    const challenge = url.searchParams.get("code_challenge")!;

    let tokenRequest: URLSearchParams | undefined;

    vi.stubGlobal(
      "fetch",
      async (
        input: Parameters<typeof fetch>[0],
        init?: Parameters<typeof fetch>[1],
      ) => {
        const href = requestUrl(input);
        if (!href.includes("oauth2.googleapis.com/token")) {
          throw new Error(`Unexpected fetch: ${href}`);
        }

        tokenRequest = new URLSearchParams(
          typeof init?.body === "string" ? init.body : String(init?.body ?? ""),
        );

        return new Response(JSON.stringify({ error: "invalid_grant" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      },
    );

    const res = await callback(
      `code=ATTACKER_CODE_CANARY&state=${encodeURIComponent(state)}`,
      cookies,
    );

    expect(tokenRequest).toBeDefined();
    expect(sha256(tokenRequest!.get("code_verifier")!)).toBe(challenge);
    expect(sessionCookie(res)).toBeUndefined();
  });
});
