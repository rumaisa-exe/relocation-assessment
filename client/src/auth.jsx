import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me').then((d) => setUser(d.user)).catch(() => setToken(null)).finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(d.token); setUser(d.user); return d.user;
  };
  const signup = async (name, email, password) => {
    const d = await api('/auth/signup', { method: 'POST', body: { name, email, password } });
    setToken(d.token); setUser(d.user); return d.user;
  };
  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* already logged out */ }
    setToken(null); setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, signup, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
