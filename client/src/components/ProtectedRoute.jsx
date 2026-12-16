import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { currentUser, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="page-status">
        <div className="spinner" aria-label="Checking session" />
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
