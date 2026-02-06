import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../lib/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('authToken'));
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;

    (async () => {
      try {
        const me = await apiClient.get('/auth/me', token);
        setUser(me);
      } catch {
        setUser(null);
        setToken(null);
        localStorage.removeItem('authToken');
      }
    })();
  }, [token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('authToken', res.token);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogleDemo = async () => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/google-demo', {});
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('authToken', res.token);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const register = async (email, password, fullName) => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/register', { email, password, fullName });
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('authToken', res.token);
      navigate('/kyc');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('authToken');
    navigate('/login');
  };

  const value = { user, token, loading, login, loginWithGoogleDemo, register, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

