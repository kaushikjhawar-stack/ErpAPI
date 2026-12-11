import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('initializing'); // 'initializing' | 'authenticated' | 'unauthenticated'

  const syncSession = useCallback(async () => {
    const validUser = await authService.verifySession();
    if (validUser) {
      setUser(validUser);
      setStatus('authenticated');
    } else {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    syncSession();
  }, [syncSession]);

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === null || event.key === authService.SESSION_KEY) {
        syncSession();
      }
    }

    function handlePageShow() {
      syncSession();
    }

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [syncSession]);

  const login = useCallback(async (email, password) => {
    const sessionUser = await authService.login(email, password);
    setUser(sessionUser);
    setStatus('authenticated');
    return sessionUser;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isInitializing: status === 'initializing',
      isAuthenticated: status === 'authenticated' && Boolean(user),
      login,
      logout,
    }),
    [user, status, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}