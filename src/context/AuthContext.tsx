"use client"

// TODO-FIREBASE: ce fichier remplace l'ancien système "sans mot de passe" de
// /login. Il branche Firebase Authentication (email/mot de passe) et
// synchronise en temps réel le profil Firestore `users/{uid}` (rôle,
// enseigne, commission, statut actif...).
//
// Rappel sécurité : le `role` lu ici sert UNIQUEMENT à adapter l'affichage
// (quel menu, quel dashboard). La vraie autorisation est faite par
// `firestore.rules` via le Custom Claim `request.auth.token.role` — voir
// la Cloud Function `createUserAccount` dans /functions qui positionne ce
// Custom Claim à la création du compte.

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { UserProfile } from '@/lib/types';

interface AuthContextValue {
  /** Utilisateur Firebase Auth brut (uid, email...). */
  firebaseUser: FirebaseUser | null;
  /** Profil métier Firestore (rôle, magasin, commission, active...). */
  profile: UserProfile | null;
  /** true tant qu'on ne sait pas encore si quelqu'un est connecté. */
  loading: boolean;
  /** Message d'erreur lisible pour l'utilisateur, ou null. */
  error: string | null;
  /** true si l'utilisateur est connecté mais n'a pas de profil Firestore. */
  needsProfile: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(code: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return "Adresse email invalide.";
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return "Email ou mot de passe incorrect.";
    case 'auth/too-many-requests':
      return "Trop de tentatives. Réessayez dans quelques minutes.";
    default:
      return "Impossible de se connecter. Réessayez.";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setNeedsProfile(false);
        setLoading(false);
      }
    });
    return unsubscribeAuth;
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;

    setLoading(true);
    // TODO-FIREBASE: onSnapshot (pas getDoc) pour qu'un admin qui désactive
    // ce compte ou change son rôle en direct déconnecte/reconfigure la
    // session immédiatement, sans que l'utilisateur ait à recharger la page.
    const unsubscribeProfile = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (!snap.exists()) {
          // Compte Auth valide mais sans document Firestore correspondant :
          // Permettre à l'utilisateur de rester connecté pour créer son profil
          setNeedsProfile(true);
          setProfile(null);
          setLoading(false);
          return;
        }
        const data = snap.data() as UserProfile;
        if (data.active === false) {
          setError("Ce compte a été désactivé.");
          firebaseSignOut(auth);
          setProfile(null);
          setNeedsProfile(false);
          setLoading(false);
          return;
        }
        setProfile(data);
        setNeedsProfile(false);
        setLoading(false);
      },
      () => {
        // Règles Firestore refusent la lecture (ne devrait pas arriver pour
        // son propre document, mais on fail-safe proprement).
        setError("Impossible de charger votre profil.");
        setLoading(false);
      }
    );
    return unsubscribeProfile;
  }, [firebaseUser]);

  const login = async (email: string, password: string) => {
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e: any) {
      const message = mapAuthError(e?.code ?? '');
      setError(message);
      throw new Error(message);
    }
  };

  const logout = async () => {
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ firebaseUser, profile, loading, error, needsProfile, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé à l\'intérieur de <AuthProvider>');
  return ctx;
}
