import React, { createContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';
import userService from '../services/userService';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const persistUser = useCallback((userData) => {
    setUser(userData);
    if (userData) {
      localStorage.setItem('user', JSON.stringify(userData));
    } else {
      localStorage.removeItem('user');
    }
  }, []);

  // Initialize Session on Load & Refresh from Backend if Token Exists
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      const storedUser = localStorage.getItem('user');
      let token = localStorage.getItem('gym_token');

      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser);
          const normalizedUser = parsed?.user || parsed;
          if (!token && parsed?.token) {
            token = parsed.token;
            localStorage.setItem('gym_token', token);
          }
          if (isMounted) setUser(normalizedUser);
        } catch (e) {
          console.error('Data corruption detected');
          localStorage.removeItem('user');
        }
      }

      if (token) {
        try {
          const data = await authService.getMe();
          if (isMounted && data?.user) {
            persistUser(data.user);
          }
        } catch (err) {
          if (err.response?.status === 401 && isMounted) {
            authService.logout();
            persistUser(null);
          }
        }
      }

      if (isMounted) setIsLoading(false);
    };

    initializeAuth();
    return () => {
      isMounted = false;
    };
  }, [persistUser]);

  // --- LOGIN ---
  const login = async (email, password) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.login(email, password);
      persistUser(response.user);
      return response.user;
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // --- REGISTER ---
  const register = async (userData) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.register(userData);
      persistUser(response.user);
      return response.user;
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // --- LOGOUT ---
  const logout = () => {
    authService.logout();
    persistUser(null);
    window.location.href = '/login';
  };

  // --- UPDATE PROFILE (Persisted to MongoDB) ---
  const updateProfile = async (updates) => {
    if (!user) return null;
    const response = await userService.updateProfile(updates);
    if (response?.user) {
      persistUser(response.user);
      return response.user;
    }
    return user;
  };

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    register,
    logout,
    updateProfile,
    setAuthenticatedUser: persistUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
