import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

import { Home } from "./pages/Home";
import { Login } from "./pages/Login";

export function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <header>
          <Link className="brand" to="/">
            Better Auth · Google SSO POC
          </Link>
          <nav>
            <Link to="/">Session</Link>
            <Link to="/login">Login</Link>
          </nav>
        </header>

        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>

        <footer>
          Better Auth owns the OAuth callback, state, and PKCE. The frontend has
          no custom auth logic.
        </footer>
      </div>
    </BrowserRouter>
  );
}
