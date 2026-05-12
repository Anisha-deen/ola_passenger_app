import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiService from '../services/apiService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState({
    phone: '',
    name: '',
    isProfileCompleted: false,
    id: null
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('@user_data');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error('Failed to load user data from storage', e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (userData) => {
    try {
      const newUser = { ...user, ...userData };
      setUser(newUser);
      await AsyncStorage.setItem('@user_data', JSON.stringify(newUser));
    } catch (e) {
      console.error('Failed to save user data', e);
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('@user_data');
      setUser({ phone: '', name: '', isProfileCompleted: false, id: null });
    } catch (e) {
      console.error('Failed to logout', e);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      // 1. Call Backend API
      const response = await ApiService.updateProfile({
        phone: user.phone,
        name: profileData.name
      });

      if (response.success) {
        // 2. Update local state and AsyncStorage only if server succeeded
        const newUser = { ...user, ...profileData, isProfileCompleted: true };
        setUser(newUser);
        await AsyncStorage.setItem('@user_data', JSON.stringify(newUser));
        return { success: true };
      } else {
        throw new Error(response.message || 'Server update failed');
      }
    } catch (e) {
      console.error('Failed to update profile', e);
      throw e;
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
