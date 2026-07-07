import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Demo users data - these will be created in Firestore
 * Note: You must first create the Firebase Auth users manually in Firebase Console
 * before running this script.
 */
const demoUsers = [
  {
    uid: 'demo-operator-uid', // Replace with actual Firebase Auth UID
    email: 'operator@secureparcel.com',
    displayName: 'Jean Dupont',
    role: 'OPERATOR' as const,
    active: true,
  },
  {
    uid: 'demo-agent-uid', // Replace with actual Firebase Auth UID
    email: 'agent@secureparcel.com',
    displayName: 'Marie Martin',
    role: 'AGENT' as const,
    active: true,
    storeName: 'Boutique Centre',
    commissionRate: 10,
  },
  {
    uid: 'demo-livreur-uid', // Replace with actual Firebase Auth UID
    email: 'livreur@secureparcel.com',
    displayName: 'Pierre Bernard',
    role: 'LIVREUR' as const,
    active: true,
  },
];

/**
 * Creates Firestore profiles for demo users.
 * Call this in browser console after creating Firebase Auth users.
 */
export async function seedDemoUsers() {
  console.log('Creating demo user profiles in Firestore...');
  
  for (const user of demoUsers) {
    try {
      await setDoc(doc(db, 'users', user.uid), {
        ...user,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      console.log(`✓ Created profile for ${user.displayName} (${user.role})`);
    } catch (error) {
      console.error(`✗ Failed to create profile for ${user.email}:`, error);
    }
  }
  
  console.log('Demo users seeded successfully!');
  console.log('You can now log in with:');
  console.log('- operator@secureparcel.com');
  console.log('- agent@secureparcel.com');
  console.log('- livreur@secureparcel.com');
}

/**
 * Run this in browser console to seed a single user by UID
 */
export async function seedSingleUser(uid: string, email: string, displayName: string, role: 'OPERATOR' | 'AGENT' | 'LIVREUR', storeName?: string) {
  try {
    const userData: any = {
      uid,
      email,
      displayName,
      role,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    if (role === 'AGENT' && storeName) {
      userData.storeName = storeName;
      userData.commissionRate = 10;
    }
    
    await setDoc(doc(db, 'users', uid), userData);
    console.log(`✓ Created profile for ${displayName} (${role})`);
    return true;
  } catch (error) {
    console.error('Failed to create user profile:', error);
    return false;
  }
}
