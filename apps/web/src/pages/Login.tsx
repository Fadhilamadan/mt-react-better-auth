import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { authClient } from "../auth-client";

const ERRORS: Record<string, string> = {
  state_mismatch: "Invalid or expired login session. Start again.",
  state_security_mismatch: "Invalid or expired login session. Start again.",
  invalid_code: "Google rejected the login code. Start again.",
  access_denied: "Google sign-in was cancelled.",
};

export function Login() {
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authUrl, setAuthUrl] = useState<string | null>(null);

  const oauthError = params.get("error");
  const message =
    error ??
    (oauthError ? (ERRORS[oauthError] ?? `Sign-in failed (${oauthError}).`) : null);

  async function signIn() {
    setBusy(true);
    setError(null);
    try {
      // The entire frontend flow. The server creates and checks
      // state + PKCE on /api/auth/callback/google.
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  async function inspect() {
    const res = await fetch("/api/auth/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: "google", callbackURL: "/" }),
    });
    const body = (await res.json()) as { url: string };
    setAuthUrl(body.url);
  }

  return (
    <section>
      <h1>Sign in</h1>
      <p>
        One frontend call. Better Auth creates and validates state + PKCE on the
        server.
      </p>

      {message ? <p className="error">{message}</p> : null}

      <button className="btn btn-google" onClick={signIn} disabled={busy}>
        {busy ? "Redirecting…" : "Sign in with Google"}
      </button>

      <p className="hint">
        Google redirect URI:{" "}
        <code>http://localhost:5173/api/auth/callback/google</code>
      </p>

      <details>
        <summary>Inspect the authorization request</summary>
        <button className="btn btn-secondary" onClick={inspect}>
          Generate URL
        </button>
        {authUrl ? (
          <>
            <p>
              Look for <code>state</code>, <code>code_challenge</code>, and{" "}
              <code>code_challenge_method=S256</code>.
            </p>
            <pre>{authUrl}</pre>
          </>
        ) : null}
      </details>
    </section>
  );
}
