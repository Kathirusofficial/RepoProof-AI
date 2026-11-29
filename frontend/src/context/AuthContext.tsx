import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isGitHubConnected: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginAsDemo: () => void;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  toggleGitHubConnection: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('repoproof_token'));
  const [isGitHubConnected, setIsGitHubConnected] = useState<boolean>(
    localStorage.getItem('repoproof_gh_connected') === 'true'
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize or verify token
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('repoproof_token');
      if (savedToken) {
        try {
          const res = await api.auth.getMe();
          if (res.data?.data) {
            setUser(res.data.data);
            setIsGitHubConnected(Boolean(res.data.data.githubUsername));
          }
        } catch {
          // If server is not yet running or token is invalid, keep stored demo session if active
          const isDemo = localStorage.getItem('repoproof_is_demo');
          if (isDemo === 'true') {
            loadDemoSession();
          } else {
            localStorage.removeItem('repoproof_token');
            setToken(null);
            setUser(null);
          }
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const loadDemoSession = () => {
    const demoUser: User = {
      id: 'demo-user-id-001',
      email: 'alex.rivera@repoproof.ai',
      name: 'Alex Rivera (Demo)',
      role: 'developer',
      githubUsername: 'alexrivera-dev',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      bio: 'Senior Distributed Systems Engineer & React Specialist. Building verifiable engineering workflows.',
      isDemo: true,
      authMethod: 'simulated-demo',
      settings: {
        theme: 'dark',
        emailNotifications: true,
        publicProfile: true,
      },
    };
    setUser(demoUser);
    setToken('demo-jwt-token-active');
    setIsGitHubConnected(true);
    localStorage.setItem('repoproof_token', 'demo-jwt-token-active');
    localStorage.setItem('repoproof_gh_connected', 'true');
    localStorage.setItem('repoproof_is_demo', 'true');
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await api.auth.login({ email, password });
      const { user: userData, token: userToken } = res.data.data;
      setUser(userData);
      setToken(userToken);
      setIsGitHubConnected(Boolean(userData.githubUsername));
      localStorage.setItem('repoproof_token', userToken);
      localStorage.setItem('repoproof_gh_connected', String(Boolean(userData.githubUsername)));
      localStorage.removeItem('repoproof_is_demo');
    } finally {
      setIsLoading(false);
    }
  };

  const loginAsDemo = () => {
    loadDemoSession();
  };

  const register = async (name: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await api.auth.register({ name, email, password });
      const { user: userData, token: userToken } = res.data.data;
      setUser(userData);
      setToken(userToken);
      localStorage.setItem('repoproof_token', userToken);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setIsGitHubConnected(false);
    localStorage.removeItem('repoproof_token');
    localStorage.removeItem('repoproof_gh_connected');
    localStorage.removeItem('repoproof_is_demo');
  };

  const toggleGitHubConnection = () => {
    const newState = !isGitHubConnected;
    setIsGitHubConnected(newState);
    localStorage.setItem('repoproof_gh_connected', String(newState));
    if (user) {
      setUser({
        ...user,
        githubUsername: newState ? 'alexrivera-dev' : undefined,
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user || token),
        isGitHubConnected,
        isLoading,
        login,
        loginAsDemo,
        register,
        logout,
        toggleGitHubConnection,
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
