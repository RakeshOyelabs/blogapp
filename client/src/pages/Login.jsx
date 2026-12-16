import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || "/";
  const registeredEmail = location.state?.email || "";
  const registeredBanner = location.state?.registered
    ? registeredEmail
      ? `Account created for ${registeredEmail}! Sign in with your password.`
      : "Account created! Sign in with your email and password."
    : "";

  const [inputs, setInputs] = useState({ email: registeredEmail, password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setInputs((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!inputs.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputs.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!inputs.password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      await login({
        email: inputs.email.trim(),
        password: inputs.password,
      });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth__card">
        <Link to="/" className="auth__brand">
          Oyelabs Blog
        </Link>
        <h1>Login</h1>
        <p className="auth__subtitle">Welcome back. Sign in to write and manage your stories.</p>

        {registeredBanner && <div className="alert alert--success">{registeredBanner}</div>}
        {error && (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="auth__field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={inputs.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth__field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={inputs.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" className="auth__submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Login"}
          </button>
        </form>

        <span className="auth__switch">
          Don&apos;t have an account? <Link to="/register">Register</Link>
        </span>
      </div>
    </div>
  );
}
