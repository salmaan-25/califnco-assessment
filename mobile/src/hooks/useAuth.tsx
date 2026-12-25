import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../services/firebase/config';
import { registerForPushNotifications } from '../services/notifications';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isApprovedDealer: boolean;
  isPendingDealer: boolean;
  isRejectedDealer: boolean;
  setUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Live subscribe so Admin approving a dealer unlocks wholesale pricing instantly!
      unsubProfile = onSnapshot(
        doc(db, 'users', firebaseUser.uid),
        (snap) => {
          if (snap.exists()) {
            const profile = snap.data() as UserProfile;
            setUser(profile);
            registerForPushNotifications(profile.uid).catch(() => {});
          } else {
            setUser(null);
          }
          setLoading(false);
        },
        () => {
          setLoading(false);
        },
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const isApprovedDealer = user?.role === 'Dealer' && user?.dealerStatus === 'approved';
  const isPendingDealer = user?.role === 'Dealer' && user?.dealerStatus === 'pending';
  const isRejectedDealer = user?.role === 'Dealer' && user?.dealerStatus === 'rejected';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isApprovedDealer,
        isPendingDealer,
        isRejectedDealer,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
