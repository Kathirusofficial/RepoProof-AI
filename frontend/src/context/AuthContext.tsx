import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isGitHubConnected: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('repoproof_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('repoproof_token');
    localStorage.removeItem('repoproof_gh_connected');
    localStorage.removeItem('repoproof_is_demo');
  }, []);

  const refreshUser = useCallback(async () => {
    const savedToken = localStorage.getItem('repoproof_token');
    if (!savedToken) {
      setUser(null);
      setToken(null);
      return;
    }

    try {
      const res = await api.auth.getMe();
      if (res.data?.data) {
        setUser(res.data.data);
        setToken(savedToken);
      } else {
        logout();
      }
    } catch {
      logout();
    }
  }, [logout]);

  // Verify stored JWT strictly against backend on initial mount
  useEffect(() => {
    // Purge any legacy demo flags from prior sessions
    localStorage.removeItem('repoproof_is_demo');
    localStorage.removeItem('repoproof_gh_connected');

    const initAuth = async () => {
      const savedToken = localStorage.getItem('repoproof_token');
      if (savedToken) {
        await refreshUser();
      }
      setIsLoading(false);
    };

    initAuth();
  }, [refreshUser]);

  // React to global 401 unauthorized events
  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('repoproof:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('repoproof:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await api.auth.login({ email, password });
      const { user: userData, token: userToken } = res.data.data;
      localStorage.setItem('repoproof_token', userToken);
      setToken(userToken);
      setUser(userData);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await api.auth.register({ name, email, password });
      const { user: userData, token: userToken } = res.data.data;
      localStorage.setItem('repoproof_token', userToken);
      setToken(userToken);
      setUser(userData);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isGitHubConnected: Boolean(user?.githubUsername),
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
