import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '../types';
import { api, getStoredToken } from '../services/api';
import { disconnectSocket } from '../services/socket';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  updateUser: (updates: { name?: string; email?: string; profileImage?: string }) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  useEffect(() => {
    let mounted = true;
    if (!getStoredToken()) {
      setIsLoading(false);
      return;
    }

    api
      .getMe()
      .then((me) => {
        if (mounted) setUser(me);
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const loggedIn = await api.login(email, password);
    setUser(loggedIn);
    return loggedIn;
  };

  const signup = async (name: string, email: string, password: string) => {
    const created = await api.register(name, email, password);
    setUser(created);
    return created;
  };

  const logout = async () => {
    await api.logout();
    disconnectSocket();
    setUser(null);
  };

  const updateUser = async (updates: {
    name?: string;
    email?: string;
    profileImage?: string;
  }) => {
    const updated = await api.updateProfile(updates);
    setUser(updated);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        signup,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
