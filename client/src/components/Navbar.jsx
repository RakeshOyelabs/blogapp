import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, resolveImageUrl } from "../utils/format";

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const activeCategory = location.pathname === "/" ? searchParams.get("cat") || "" : "";

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link className="navbar__logo" to="/" onClick={() => setMobileOpen(false)}>
          <span className="navbar__logo-circle" aria-hidden="true" />
          <span className="navbar__logo-stack">
            <span className="navbar__logo-text">Oyelabs Blog</span>
            <span className="navbar__logo-sub">ART &amp; TECHNOLOGY</span>
          </span>
        </Link>

        <button
          type="button"
          className="navbar__toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`navbar__links ${mobileOpen ? "is-open" : ""}`} aria-label="Main navigation">
          <div className="navbar__categories">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.key}
                className={`navbar__cat-link ${activeCategory === cat.key ? "is-active" : ""}`}
                to={`/?cat=${cat.key}`}
                onClick={() => setMobileOpen(false)}
              >
                {cat.label.toUpperCase()}
              </Link>
            ))}
          </div>

          <div className="navbar__actions">
            {currentUser ? (
              <>
                <span className="navbar__user" title={currentUser.email}>
                  {currentUser.profile_image && (
                    <img
                      src={resolveImageUrl(currentUser.profile_image)}
                      alt={currentUser.username}
                      className="navbar__user-avatar"
                    />
                  )}
                  {currentUser.username}
                </span>
                <button type="button" className="navbar__auth-btn" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <Link className="navbar__auth-btn" to="/login" onClick={() => setMobileOpen(false)}>
                Login
              </Link>
            )}

            <Link
              className="navbar__write-btn"
              to={currentUser ? "/write" : "/login"}
              state={!currentUser ? { from: { pathname: "/write" } } : undefined}
              onClick={() => setMobileOpen(false)}
            >
              Write
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
