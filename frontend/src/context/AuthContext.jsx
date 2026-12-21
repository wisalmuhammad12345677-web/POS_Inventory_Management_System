
import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check existing login session when app opens
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await api.get("/auth/me.php");

        if (response.data.success) {
          setAdmin(response.data.admin);
          setStore(response.data.store);
        }
      } catch (error) {
        setAdmin(null);
        setStore(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Admin login
  const login = async (email, password) => {
    setLoading(true);

    try {
      const response = await api.post("/auth/login.php", {
        email,
        password,
      });

      if (response.data.success) {
        setAdmin(response.data.admin);
        setStore(response.data.store);

        return { success: true };
      }

      return {
        success: false,
        message: response.data.message,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || "Login failed.",
      };
    } finally {
      setLoading(false);
    }
  };

  // Admin logout
  const logout = async () => {
    try {
      await api.post("/auth/logout.php");
    } finally {
      setAdmin(null);
      setStore(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{ admin, store, loading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
