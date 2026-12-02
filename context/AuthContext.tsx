import React, { useState, useEffect, useRef } from 'react';
import { createContext, useContext, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AppStateStatus } from 'react-native';
import { apiService, User } from '@/services/api'; // Ensure this path is correct
import { router } from 'expo-router';
import eventEmitter from '@/services/event-emitter'; // Import the new event emitter

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (phone: string, otp: string, fullName?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearSession: () => Promise<void>;
  checkAuthStatus: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Check for an existing session on app startup
  useEffect(() => {
    const initAuth = async () => {
      console.log('Initializing auth state...');
      setIsLoading(true);
      try {
        const token = await AsyncStorage.getItem('washlink-auth-token');
        const userString = await AsyncStorage.getItem('washlink-user');

        console.log('Stored token exists:', !!token);
        console.log('Stored user exists:', !!userString);

        if (token && userString) {
          try {
            const user = JSON.parse(userString);
            console.log('Setting user from storage:', user);
            setUser(user);
            setIsAuthenticated(true);

            try {
              const response = await apiService.getCurrentUser();
              if (response.data) {
                console.log('Token validation successful, updating user data');
                setUser(response.data);
                await AsyncStorage.setItem('washlink-user', JSON.stringify(response.data));
              } else {
                console.log('Token validation failed, clearing session');
                await clearSession(); // Using the clearSession function for consistency
              }
            } catch (error) {
              console.log('Token validation failed (network issue), keeping user logged in with stored data:', error);
            }
          } catch (parseError) {
            console.error('Failed to parse user data from storage:', parseError);
            await clearSession();
          }
        } else {
          console.log('No stored auth data found');
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (error) {
        console.error('Failed to initialize auth state from storage:', error);
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
        console.log('Auth initialization complete');
      }
    };

    initAuth();
  }, []);

  // ========================================================================
  // === THIS IS THE REPLACED SECTION TO FIX THE CRASH ===
  // The old code using "window.addEventListener" is GONE.
  // This new code works on both Web and Mobile (iOS/Android).
  // ========================================================================
  useEffect(() => {
    const handleTokenExpired = () => {
      console.log('Token expired event received, clearing session');
      clearSession(); // Using your existing function to handle state updates
      router.replace('/login');
    };

    // Listen for the custom event from anywhere in the app
    eventEmitter.on('auth-token-expired', handleTokenExpired);

    // Clean up the listener when the component unmounts
    return () => {
      eventEmitter.off('auth-token-expired', handleTokenExpired);
    };
  }, []); // The empty array [] means this effect runs only once.


  // Handle app state changes to refresh authentication when app comes to foreground
  useEffect(() => {
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isAuthenticated) {
        console.log('App came to foreground, refreshing user data');
        try {
          const response = await apiService.getCurrentUser();
          if (response.data) {
            setUser(response.data);
            await AsyncStorage.setItem('washlink-user', JSON.stringify(response.data));
          } else {
            await clearSession();
            router.replace('/login');
          }
        } catch (error) {
          console.log('Failed to refresh user data on app resume:', error);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [isAuthenticated]);

  // Monitor authentication state changes
  useEffect(() => {
    console.log('Auth state changed - isAuthenticated:', isAuthenticated, 'user:', user?.full_name);
  }, [isAuthenticated, user]);

  const login = async (phone: string, otp: string, fullName?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await apiService.verifyOTP({
        phone_number: phone,
        otp_code: otp,
        full_name: fullName,
      });

      if (response.data) {
        const { user: apiUser, access_token } = response.data;
        console.log('Login successful, setting user:', apiUser);

        await AsyncStorage.setItem('washlink-auth-token', access_token);
        await AsyncStorage.setItem('washlink-user', JSON.stringify(apiUser));

        setUser(apiUser);
        setIsAuthenticated(true);

        console.log('Auth state updated - isAuthenticated:', true);

        await new Promise(resolve => setTimeout(resolve, 100));

        return { success: true };
      } else {
        console.log('Login failed:', response.error);
        return { success: false, error: response.error };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed. Please try again.' };
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await clearSession();
      setIsLoading(false);
      router.replace('/login');
    }
  };

  const refreshUser = async () => {
    try {
      const response = await apiService.getCurrentUser();
      if (response.data) {
        setUser(response.data);
        await AsyncStorage.setItem('washlink-user', JSON.stringify(response.data));
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  const clearSession = async () => {
    try {
      await AsyncStorage.multiRemove(['washlink-auth-token', 'washlink-user']);
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Error clearing session:', error);
    }
  };

  const checkAuthStatus = async (): Promise<boolean> => {
    try {
      const token = await AsyncStorage.getItem('washlink-auth-token');
      if (!token) return false;

      const response = await apiService.getCurrentUser();
      if (response.data) {
        setUser(response.data);
        setIsAuthenticated(true);
        await AsyncStorage.setItem('washlink-user', JSON.stringify(response.data));
        return true;
      } else {
        await clearSession();
        return false;
      }
    } catch (error) {
      console.log('Auth status check failed:', error);
      // If there's a network error but a token exists, we can consider them "authenticated" offline.
      const token = await AsyncStorage.getItem('washlink-auth-token');
      return !!token;
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout, refreshUser, clearSession, checkAuthStatus }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};