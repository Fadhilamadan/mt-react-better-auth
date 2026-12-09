# Better Auth Google SSO POC

A small full-stack POC for one question:

> The OIDC finding asks for `state`, `nonce`, and PKCE. With Better Auth, is
> that a frontend change or a backend change?

**Answer:** backend. Better Auth creates and validates `state` + PKCE on the
server. The frontend only calls `signIn.social()`. See
[docs/VALIDATION.md](docs/VALIDATION.md).

## Stack

- React 19 + Vite + React Router
- Better Auth 1.7.x (`better-auth/react` client)
- Hono + `@hono/node-server`
- SQLite via `better-sqlite3`

## Quick start

```bash
bash scripts/setup.sh
# edit .env with your Google credentials
pnpm dev
```

`scripts/setup.sh` installs both apps, creates `.env` with a random secret, and
applies the database schema. You can also run `pnpm bootstrap`.

Open http://localhost:5173.

## Google Cloud setup

1. Create an **OAuth client ID** → **Web application**.
2. Add this **Authorized redirect URI** exactly:

   ```
   http://localhost:5173/api/auth/callback/google
   ```

3. Put the credentials in `.env`:

   ```dotenv
   BETTER_AUTH_URL=http://localhost:5173
   BETTER_AUTH_SECRET=...
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```

The web app proxies `/api` to the API on port 3000, so the session cookie stays
same-origin.

## Demo

- `/login` → **Sign in with Google**.
- Expand **Inspect the authorization request** → **Generate URL** to see
  `state`, `code_challenge`, and `code_challenge_method=S256` on the wire.
- `/` → session details and sign out.
- Attack test: copy the callback URL from one browser and open it in a fresh
  incognito window. Expected: `/login?error=state_mismatch`, no session.

## Tests

```bash
pnpm test
```

Four offline tests (no Google credentials needed):

1. Authorization URL has `state` + PKCE S256.
2. Attacker code with a forged state is rejected.
3. Real state without the state cookie is rejected.
4. `SHA256(code_verifier)` matches `code_challenge` during the exchange.

## Layout

```
apps/api/
  src/auth.ts        Better Auth config (Google, SQLite)
  src/index.ts       Hono server, /api/auth/* -> auth.handler
  src/auth.test.ts   offline security tests
apps/web/
  src/auth-client.ts Better Auth React client
  src/pages/Login.tsx    signIn.social + request inspector
  src/pages/Home.tsx     useSession + signOut
scripts/setup.sh     one-command install
docs/VALIDATION.md   short validation write-up
```

## Commands

| Command | What it does |
|---|---|
| `bash scripts/setup.sh` | Install, create `.env`, migrate |
| `pnpm dev` | API (:3000) + web (:5173) |
| `pnpm test` | Offline security tests |
| `pnpm typecheck` | Type-check both apps |
| `pnpm build` | Build the web app |
| `pnpm db:migrate` | Apply Better Auth schema |
