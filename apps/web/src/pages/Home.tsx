import { Link } from "react-router-dom";

import { authClient } from "../auth-client";

export function Home() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <p>Loading…</p>;

  if (!session) {
    return (
      <section>
        <h1>Not signed in</h1>
        <p>This is a POC for Google SSO with Better Auth.</p>
        <Link className="btn" to="/login">
          Go to login
        </Link>
      </section>
    );
  }

  return (
    <section>
      <h1>Signed in</h1>
      <p>
        <strong>Name:</strong> {session.user.name}
      </p>
      <p>
        <strong>Email:</strong> {session.user.email}
      </p>
      <p>
        <strong>Session expires:</strong>{" "}
        {new Date(session.session.expiresAt).toLocaleString()}
      </p>
      <button
        className="btn btn-secondary"
        onClick={() => void authClient.signOut()}
      >
        Sign out
      </button>
    </section>
  );
}
