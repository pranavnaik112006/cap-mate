import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../api/client';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (userId: string, password: string) => Promise<{ must_change_password: boolean }>;
  logout: () => void;
  updateUser: (user: User) => void;
  changePassword: (currentPass: string, newPass: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('cap_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('cap_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const handleAuthExpired = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener('cap_auth_expired', handleAuthExpired);

    // Verify token validity on load
    if (token) {
      api.get<User>('/auth/me')
        .then((userData) => {
          setUser(userData);
          localStorage.setItem('cap_user', JSON.stringify(userData));
        })
        .catch(() => {
          setUser(null);
          setToken(null);
          localStorage.removeItem('cap_token');
          localStorage.removeItem('cap_user');
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }

    return () => window.removeEventListener('cap_auth_expired', handleAuthExpired);
  }, [token]);

  const login = async (userId: string, password: string) => {
    const res = await api.post<{ access_token: string; user: User; must_change_password: boolean }>('/auth/login', {
      user_id: userId,
      password: password,
    });

    localStorage.setItem('cap_token', res.access_token);
    localStorage.setItem('cap_user', JSON.stringify(res.user));
    setToken(res.access_token);
    setUser(res.user);

    return { must_change_password: res.must_change_password };
  };

  const logout = () => {
    localStorage.removeItem('cap_token');
    localStorage.removeItem('cap_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('cap_user', JSON.stringify(updatedUser));
  };

  const changePassword = async (currentPass: string, newPass: string) => {
    await api.post('/auth/change-password', {
      current_password: currentPass,
      new_password: newPass,
    });
    if (user) {
      const updated = { ...user, must_change_password: false };
      updateUser(updated);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, logout, updateUser, changePassword }}>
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
