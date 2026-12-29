import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, setUnauthorizedHandler } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { push } = useToast();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authApi.me()
      .then((response) => {
        if (active) setUser(response.data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser((current) => {
        if (current) push({ type: 'error', message: 'Your session expired. Please log in again.' });
        return null;
      });
    });
  }, [push]);

  const value = useMemo(() => ({
    user,
    loading,
    setUser,
    async login(body) {
      const response = await authApi.login(body);
      setUser(response.data.user);
      return response.data.user;
    },
    async register(body) {
      const response = await authApi.register(body);
      setUser(response.data.user);
      return response.data.user;
    },
    async logout() {
      await authApi.logout();
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
