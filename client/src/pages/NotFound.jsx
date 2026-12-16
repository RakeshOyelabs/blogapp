import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="empty-state">
      <h2>404 — Page Not Found</h2>
      <p>The page you are looking for does not exist or may have been moved.</p>
      <Link to="/" className="btn-outline-teal">
        Go to Homepage
      </Link>
    </div>
  );
}
