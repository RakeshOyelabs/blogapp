import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [inputs, setInputs] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [profileFile, setProfileFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!profileFile) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(profileFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profileFile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setInputs((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError("Profile image must be a JPEG, PNG, WEBP, or GIF file.");
      e.target.value = "";
      return;
    }

    if (selected.size > MAX_AVATAR_BYTES) {
      setError("Profile image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    setError("");
    setProfileFile(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const username = inputs.username.trim();
    const email = inputs.email.trim();

    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
      setError("Username must be 3–30 characters (letters, numbers, _, ., -).");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (inputs.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      if (profileFile) {
        const formData = new FormData();
        formData.append("username", username);
        formData.append("email", email);
        formData.append("password", inputs.password);
        formData.append("profile_image", profileFile);
        await register(formData);
      } else {
        await register({ username, email, password: inputs.password });
      }
      navigate("/login", { state: { registered: true, email } });
    } catch (err) {
      setError(err?.response?.data?.message || "Registration failed. Please try again.");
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
        <h1>Register</h1>
        <p className="auth__subtitle">Create an author account to publish on Oyelabs Blog.</p>

        {error && (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="auth__field auth__field--avatar">
            <label htmlFor="reg-avatar">Profile Image (optional)</label>
            <div className="auth__avatar-row">
              {previewUrl ? (
                <img src={previewUrl} alt="Selected profile preview" className="auth__avatar-preview" />
              ) : (
                <div className="auth__avatar-placeholder" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
              )}

              <div className="auth__avatar-controls">
                <input
                  id="reg-avatar"
                  type="file"
                  name="profile_image"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                />
                {profileFile && (
                  <button
                    type="button"
                    className="auth__avatar-remove"
                    onClick={() => setProfileFile(null)}
                  >
                    Remove image
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="auth__field">
            <label htmlFor="reg-username">Username</label>
            <input
              id="reg-username"
              type="text"
              name="username"
              placeholder="e.g. jane_doe"
              value={inputs.username}
              onChange={handleChange}
              autoComplete="username"
              required
            />
          </div>

          <div className="auth__field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              name="password"
              placeholder="At least 6 characters"
              value={inputs.password}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </div>

          <button type="submit" className="auth__submit" disabled={submitting}>
            {submitting ? "Creating account..." : "Register"}
          </button>
        </form>

        <span className="auth__switch">
          Already have an account? <Link to="/login">Login</Link>
        </span>
      </div>
    </div>
  );
}
