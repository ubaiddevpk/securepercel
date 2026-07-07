import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Creates an initial admin user profile in Firestore.
 * Run this after creating a Firebase Auth user manually.
 */
export async function seedAdminUser(uid: string, email: string, displayName: string) {
  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      email,
      displayName,
      role: 'ADMIN',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    console.log('Admin user profile created successfully in Firestore');
    return true;
  } catch (error) {
    console.error('Error creating admin user profile:', error);
    return false;
  }
}

/**
 * Run this function in the browser console after logging in
 * to create your profile if it doesn't exist.
 */
export async function seedCurrentUser() {
  const { auth } = await import('./firebase');
  const user = auth.currentUser;
  if (!user) {
    console.error('No user logged in');
    return false;
  }
  return seedAdminUser(user.uid, user.email!, user.displayName || 'Admin');
}
