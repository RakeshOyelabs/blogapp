import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const STORAGE_KEY = "oyelabs_blog_user";

export const AuthContext = createContext(null);

export function AuthContextProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function syncSession() {
      try {
        const res = await api.get("/auth/me");
        if (!active) return;
        setCurrentUser(res.data);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
      } catch (err) {
        if (!active) return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setCurrentUser(null);
          localStorage.removeItem(STORAGE_KEY);
        }
      } finally {
        if (active) setAuthReady(true);
      }
    }

    syncSession();
    return () => {
      active = false;
    };
  }, []);

  const login = async (inputs) => {
    const res = await api.post("/auth/login", inputs);
    setCurrentUser(res.data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
    return res.data;
  };

  const register = async (inputs) => {
    const res = await api.post("/auth/register", inputs);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setCurrentUser(null);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, authReady, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthContextProvider");
  }
  return ctx;
}
