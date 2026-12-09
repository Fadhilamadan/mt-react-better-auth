# Validation: Google SSO with Better Auth

## The finding

The OIDC flow needs `state`, PKCE, and ideally `nonce`. The reported attack: a
victim opens the attacker's callback URL, the browser exchanges the attacker's
`code`, and the victim ends up logged in as the attacker.

## Answer

With Better Auth, this is **not a frontend fix**. Better Auth is a backend
library. You configure it once on the server with Google, and the server creates
and validates `state` + PKCE for every login.

```ts
// apps/api/src/auth.ts
betterAuth({
  socialProviders: {
    google: { clientId: env.googleId, clientSecret: env.googleSecret },
  },
});
```

```ts
// apps/web/src/pages/Login.tsx
await authClient.signIn.social({ provider: "google" });
```

There is no custom `state`, `nonce`, or PKCE code in the frontend.

## What the server does

On `POST /api/auth/sign-in/social`:

1. Creates `state`.
2. Creates a PKCE `code_verifier` and `code_challenge` (S256).
3. Stores both server-side.
4. Sends Google `state`, `code_challenge`, and `code_challenge_method=S256`.

On `GET /api/auth/callback/google`:

1. Compares the returned `state` with the stored state and state cookie.
2. Sends `code_verifier` with the code exchange.
3. Validates the ID token.
4. Sets the session cookie.

The frontend never sees the `code` and stores no `state`.

## Who owns each control

| Control | Owner | Why |
|---|---|---|
| `state` | Backend | Must match a server-stored value and cookie |
| PKCE verifier / challenge | Backend | The verifier goes to Google's token endpoint |
| `nonce` | Backend | Requires ID-token validation |
| Session cookie | Backend | HttpOnly, not readable by JS |

## Evidence

From `apps/api/src/auth.test.ts` (`pnpm test`):

- The authorization URL contains `state`, `code_challenge`, and
  `code_challenge_method=S256`.
- `?code=ATTACKER&state=forged` → `302 /login?error=state_mismatch`, no session.
- A real state value without the state cookie → rejected.
- With a valid state, `SHA256(code_verifier)` equals the `code_challenge`.

## Try the attack

1. In a normal window, sign in with Google and copy the callback URL
   (`/api/auth/callback/google?code=...&state=...`) before it is used.
2. Paste that URL into a fresh incognito window.
3. You should land on `/login?error=state_mismatch` with no session.

## Limitations

- Better Auth does not send `nonce` for Google's redirect flow. `state` + PKCE
  cover the reported attack; add `nonce` server-side only if policy requires it.
- If the callback must stay on the frontend, Better Auth's native login cannot
  be used. A frontend `state` check is then a stopgap for this attack, but PKCE
  and `nonce` still need the backend.
- Google's redirect URI must point to whoever handles the callback. For this
  POC: `http://localhost:5173/api/auth/callback/google`.
