import { createContext, useContext, useState, useCallback } from "react";
import { apiRequest, setSession, clearSession, getStoredUser } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());

  // login() accepte { email, mot_de_passe, captchaId, captchaAnswer }.
  // ⚠️ Adapte les noms de champs captchaId/captchaAnswer si ton implémentation
  // du verrouillage/CAPTCHA côté backend utilise d'autres noms.
  const login = useCallback(async (credentials) => {
    const data = await apiRequest("/auth/login", { method: "POST", body: credentials });
    setSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await apiRequest("/auth/register", { method: "POST", body: payload });
    setSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
