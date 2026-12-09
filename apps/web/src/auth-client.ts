import { createAuthClient } from "better-auth/react";

// Same-origin: Vite proxies /api to the Better Auth server.
export const authClient = createAuthClient();
