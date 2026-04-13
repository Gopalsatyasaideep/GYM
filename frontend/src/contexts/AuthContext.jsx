import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = user && ['SuperAdmin', 'RegionalManager', 'BranchManager'].includes(user.role);
  const isStaff = user && ['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk'].includes(user.role);
  const isMember = user?.role === 'Member';

  const fetchUser = useCallback(async () => {
    const token = localStorage.getItem('gbg_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await authAPI.getMe();
      setUser(data.data.user);
      setMember(data.data.member);
    } catch {
      localStorage.removeItem('gbg_token');
      localStorage.removeItem('gbg_refresh_token');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    // If OTP required (staff/admin), don't store tokens yet
    if (data.requiresOtp) {
      return { requiresOtp: true, otpToken: data.otpToken, user: data.data.user };
    }
    localStorage.setItem('gbg_token', data.data.accessToken);
    localStorage.setItem('gbg_refresh_token', data.data.refreshToken);
    setUser(data.data.user);
    setMember(data.data.member);
    return data.data;
  };

  const verifyOtp = async (otpToken, otp) => {
    const { data } = await authAPI.verifyOtp({ otpToken, otp });
    localStorage.setItem('gbg_token', data.data.accessToken);
    localStorage.setItem('gbg_refresh_token', data.data.refreshToken);
    setUser(data.data.user);
    setMember(data.data.member);
    return data.data;
  };

  const register = async (formData) => {
    const { data } = await authAPI.register(formData);
    localStorage.setItem('gbg_token', data.data.accessToken);
    localStorage.setItem('gbg_refresh_token', data.data.refreshToken);
    setUser(data.data.user);
    return data.data;
  };

  const logout = () => {
    localStorage.removeItem('gbg_token');
    localStorage.removeItem('gbg_refresh_token');
    setUser(null);
    setMember(null);
  };

  return (
    <AuthContext.Provider value={{
      user, member, loading, login, verifyOtp, register, logout, fetchUser,
      isAdmin, isStaff, isMember,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
