import { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from './api.js';

// Shares "who is logged in" with every component, without passing it down through props.
const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // With a saved token, wait for the server to confirm it before showing any page.
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  useEffect(() => {
    if (!tokenStore.get()) return;
    api
      .getCurrentUser()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  function saveSession({ token, user }) {
    tokenStore.set(token);
    setUser(user);
  }

  function logout() {
    tokenStore.clear();
    setUser(null);
  }

  useEffect(() => {
    window.addEventListener('session-expired', logout);
    return () => window.removeEventListener('session-expired', logout);
  }, []);

  const value = {
    user,
    loading,
    login: async (details) => saveSession(await api.login(details)),
    register: async (details) => saveSession(await api.register(details)),
    logout,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
