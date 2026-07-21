import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase/firebaseConfig';

const AuthContext = createContext({
  user: null,
  isLoading: true,
  login: async (email, password) => {},
  logout: async () => {}
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // We enforce a minimum duration (e.g. 2000ms) to allow brand intro animations to run smoothly.
    const minSplashDuration = new Promise((resolve) => setTimeout(resolve, 2000));

    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        try {
          await minSplashDuration; // Await minimum timer to finish
          if (firebaseUser) {
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName || 'Administrator',
            });
          } else {
            setUser(null);
          }
        } catch (err) {
          console.error("Auth initialization error:", err);
        } finally {
          setIsLoading(false);
        }
      });
      return unsubscribe;
    } else {
      // In Mock Mode, mock session loading sequence
      minSplashDuration.then(() => {
        setIsLoading(false);
      });
    }
  }, []);

  const login = async (email, password) => {
    setIsLoading(true);
    try {
      if (isFirebaseConfigured && auth) {
        // Real authentication on Firebase console
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName || 'Administrator',
        });
      } else {
        // Mock authentication check
        if (email.toLowerCase().trim() === 'admin@dairy.com' && password === 'admin123') {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          setUser({
            uid: 'mock-uid-1234',
            email: 'admin@dairy.com',
            displayName: 'Admin User (Mock)',
          });
        } else {
          throw new Error('Invalid email or password. Try: admin@dairy.com / admin123');
        }
      }
    } catch (error) {
      setIsLoading(false);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      if (isFirebaseConfigured && auth) {
        await signOut(auth);
      }
      setUser(null);
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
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
