import {
  setHeaderToken,
  removeHeaderToken,
  refreshAccessToken,
} from "@/services/axiosInstance";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext();

function AuthProvider({ children }) {
  const [token, setToken] = useState(null);

  // The access token lives in memory only: restore the session from the
  // refresh_token cookie on app load (e.g. a new tab) instead of waiting
  // for the first request to fail with a 401.
  useEffect(() => {
    let cancelled = false;
    refreshAccessToken().then((newToken) => {
      if (!cancelled && newToken) setToken(newToken);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (token) {
      setHeaderToken(token);
    } else {
      removeHeaderToken();
    }
  }, [token]);

  const contextValue = useMemo(
    () => ({
      token,
      setToken,
    }),
    [token]
  );
  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined)
    throw new Error("AuthContext was used outside of AuthProvider");
  return context;
}

export { AuthProvider, useAuth };
