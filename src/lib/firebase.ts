// TODO-FIREBASE: point d'entrée unique du SDK Firebase côté client.
//
// Toutes les variables NEXT_PUBLIC_FIREBASE_* doivent être définies dans
// `.env.local` (voir `.env.local.example` à la racine du projet) et sur la
// plateforme d'hébergement (Vercel / Firebase Hosting / App Hosting) au
// moment du déploiement. Elles sont publiques par nature (préfixe
// NEXT_PUBLIC_) : la vraie sécurité repose sur `firestore.rules`, pas sur le
// secret de ces valeurs.
import { initializeApp, getApps, getApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Next.js recharge ce module à chaud en dev : getApps() évite l'erreur
// "Firebase App named '[DEFAULT]' already exists".
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);

// TODO-FIREBASE: pour développer sans toucher au projet Firebase réel,
// démarrer les émulateurs (`firebase emulators:start`) puis décommenter :
//
// if (process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === 'true') {
//   connectAuthEmulator(auth, 'http://127.0.0.1:9099');
//   connectFirestoreEmulator(db, '127.0.0.1', 8080);
//   connectFunctionsEmulator(functions, '127.0.0.1', 5001);
// }
