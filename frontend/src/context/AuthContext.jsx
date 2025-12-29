import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if user is authenticated on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data);
      setError(null);
    } catch (err) {
      setUser(null);
      // Don't set error for 401, it's expected when not logged in
      if (err.response?.status !== 401) {
        console.error('Auth check error:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const requestMagicLink = async (email) => {
    try {
      const response = await api.post('/auth/request-magic-link', { email });
      return response.data;
    } catch (err) {
      throw err.response?.data?.error || 'Failed to send magic link';
    }
  };

  const verifyToken = async (token) => {
    try {
      const response = await api.get(`/auth/verify?token=${token}`);
      setUser(response.data.user);
      return response.data;
    } catch (err) {
      throw err.response?.data?.error || 'Invalid or expired link';
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
    }
  };

  const updateProfile = async (data) => {
    try {
      const response = await api.patch('/auth/me', data);
      setUser(prev => ({ ...prev, ...response.data }));
      return response.data;
    } catch (err) {
      throw err.response?.data?.error || 'Failed to update profile';
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      error,
      isAuthenticated: !!user,
      requestMagicLink,
      verifyToken,
      logout,
      updateProfile,
      refreshUser: checkAuth
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
