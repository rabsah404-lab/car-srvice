import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, UserRole } from '../types/autocare';
import { seedCatalogIfEmpty, syncDreamonxOmanCatalogIfNeeded } from '../services/firestoreService';

const BOOTSTRAP_OPERATOR_EMAIL = 'rabsah404@gmail.com';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  registerWithEmail: (params: {
    displayName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeRole(rawRole?: string, isOperator = false): UserRole {
  if (isOperator) return 'employee';
  if (
    rawRole === 'employee' ||
    rawRole === 'mechanic' ||
    rawRole === 'service_manager' ||
    rawRole === 'admin'
  ) {
    return 'employee';
  }
  return 'customer';
}

function normalizeUserProfile(raw: Record<string, unknown>, isOperator = false): UserProfile {
  return {
    uid: String(raw.uid || ''),
    email: String(raw.email || ''),
    displayName: String(raw.displayName || 'DreamonX Member'),
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    address: typeof raw.address === 'string' ? raw.address : '',
    photoUrl: typeof raw.photoUrl === 'string' ? raw.photoUrl : '',
    role: normalizeRole(typeof raw.role === 'string' ? raw.role : 'customer', isOperator),
    savedServiceIds: Array.isArray(raw.savedServiceIds) ? (raw.savedServiceIds as string[]) : [],
    emailNotifications: raw.emailNotifications !== false,
    accountStatus: raw.accountStatus === 'suspended' ? 'suspended' : 'active',
    createdAt: String(raw.createdAt || new Date().toISOString()),
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  const ensureUserProfile = async (
    user: User,
    extra?: { displayName?: string; phone?: string }
  ) => {
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      const isOperator =
        user.emailVerified && user.email?.toLowerCase() === BOOTSTRAP_OPERATOR_EMAIL;

      let staffRole: UserRole | null = null;
      if (isOperator) {
        staffRole = 'employee';
      } else {
        try {
          const staffSnap = await getDoc(doc(db, 'staffRoles', user.uid));
          if (staffSnap.exists()) {
            staffRole = normalizeRole(staffSnap.data().role as string, false);
          }
        } catch {
          // Standard customer user
        }
      }

      if (!snap.exists()) {
        const now = new Date().toISOString();
        const displayName =
          extra?.displayName?.trim() ||
          user.displayName ||
          user.email?.split('@')[0] ||
          'DreamonX Member';
        const initialRole: UserRole = staffRole || 'customer';
        const newProfile: UserProfile = {
          uid: user.uid,
          email: user.email || '',
          displayName,
          phone: extra?.phone || '',
          address: '',
          photoUrl: user.photoURL || '',
          role: initialRole,
          savedServiceIds: [],
          emailNotifications: true,
          accountStatus: 'active',
          createdAt: now,
          updatedAt: now,
        };
        await setDoc(userRef, newProfile);
        setProfile(newProfile);
      } else {
        const existingData = snap.data() as Record<string, unknown>;
        const normalized = normalizeUserProfile(existingData, isOperator || staffRole === 'employee');
        if (isOperator && existingData.role !== 'employee') {
          await setDoc(
            userRef,
            { ...existingData, role: 'employee', updatedAt: new Date().toISOString() },
            { merge: true }
          );
        }
        setProfile(normalized);
      }

      if (isOperator) {
        void seedCatalogIfEmpty().then(() => syncDreamonxOmanCatalogIfNeeded());
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }
  };

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (user) {
        const isOperator =
          user.emailVerified && user.email?.toLowerCase() === BOOTSTRAP_OPERATOR_EMAIL;
        try {
          await ensureUserProfile(user);
          unsubProfile = onSnapshot(
            doc(db, 'users', user.uid),
            (snap) => {
              if (snap.exists()) {
                setProfile((prev) =>
                  normalizeUserProfile(
                    snap.data() as Record<string, unknown>,
                    isOperator || prev?.role === 'employee'
                  )
                );
              }
            },
            (err) => {
              handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
            }
          );
        } catch (err) {
          console.error('Error syncing user profile:', err);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
      setAuthReady(true);
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signInWithEmail = async (email: string, password: string, rememberMe = true) => {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, password);
  };

  const registerWithEmail = async (params: {
    displayName: string;
    email: string;
    password: string;
    phone?: string;
  }) => {
    const cred = await createUserWithEmailAndPassword(auth, params.email, params.password);
    await updateProfile(cred.user, { displayName: params.displayName });
    await ensureUserProfile(cred.user, {
      displayName: params.displayName,
      phone: params.phone,
    });
  };

  const sendResetEmail = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const changePassword = async (newPassword: string) => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await updatePassword(auth.currentUser, newPassword);
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    await ensureUserProfile(auth.currentUser);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        authReady,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendResetEmail,
        changePassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
