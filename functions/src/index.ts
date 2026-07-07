import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';
import * as admin from 'firebase-admin';

admin.initializeApp();
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

// ============================================================================
// createUserAccount
//
// TODO-FIREBASE : seule façon correcte de créer un compte "pour quelqu'un
// d'autre" — le SDK client (`createUserWithEmailAndPassword`) connecterait
// le navigateur de l'admin en tant que nouvel utilisateur, ce qu'on ne veut
// évidemment pas. Cette Cloud Function utilise firebase-admin, qui n'a pas
// cette limite.
//
// Bootstrap du tout premier admin : cette fonction refuse d'agir tant que
// l'appelant n'a pas déjà le Custom Claim role=ADMIN, donc pour créer le
// tout premier compte admin, positionner son claim manuellement une fois
// (Console Firebase > Authentication, ou script one-off avec
// `admin.auth().setCustomUserClaims(uid, { role: 'ADMIN' })`), puis créer
// tous les comptes suivants via cette fonction.
// ============================================================================
export const createUserAccount = onCall(async (request) => {
  if (!request.auth || request.auth.token.role !== 'ADMIN') {
    throw new HttpsError('permission-denied', "Seul un administrateur peut créer un compte.");
  }

  const { displayName, email, role, storeName, commissionRate } = request.data as {
    displayName: string;
    email: string;
    role: 'ADMIN' | 'AGENT' | 'LIVREUR' | 'OPERATOR';
    storeName?: string;
    commissionRate?: number;
  };

  if (!displayName || !email || !role) {
    throw new HttpsError('invalid-argument', 'Nom, email et rôle sont requis.');
  }

  // Mot de passe temporaire fort, à communiquer à l'utilisateur : il devra
  // le changer dès sa première connexion (à faire depuis /login, via
  // `sendPasswordResetEmail` par exemple).
  const temporaryPassword = admin.auth().app ? generateTemporaryPassword() : generateTemporaryPassword();

  const userRecord = await admin.auth().createUser({
    email,
    password: temporaryPassword,
    displayName,
  });

  await admin.auth().setCustomUserClaims(userRecord.uid, { role });

  await admin.firestore().collection('users').doc(userRecord.uid).set({
    uid: userRecord.uid,
    email,
    displayName,
    role,
    active: true,
    createdAt: Date.now(),
    ...(role === 'AGENT' ? { storeName: storeName || '', commissionRate: commissionRate ?? 10 } : {}),
  });

  return { temporaryPassword };
});

function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  let pwd = '';
  for (let i = 0; i < 14; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
}

// ============================================================================
// validateParcelPrice (anti-fraude)
//
// TODO-FIREBASE : voir src/lib/pricing.ts. La grille tarifaire ci-dessous
// DOIT rester identique à celle du client — c'est dupliqué ici (les
// Cloud Functions sont un projet TypeScript séparé du front) plutôt que
// partagé, donc toute modification de la grille doit être répercutée aux
// DEUX endroits.
//
// Si le prix envoyé par le client s'écarte du prix recalculé côté serveur,
// on corrige silencieusement le document (prix + commission) et on trace la
// correction dans le journal d'audit, plutôt que de bloquer après coup
// (le colis existe déjà, une suppression serait plus perturbante pour
// l'agent qu'une correction).
// ============================================================================
const MINIMUM_PARCEL_PRICE = 20;
const PHONE_FLAT_RATE = 35;
const MEDICATION_PRICE_PER_BOX = 5;
const CLOTHING_PRICE_PER_KG_STANDARD = 10;
const CLOTHING_PRICE_PER_KG_URGENT = 20;

function serverCalculatedPrice(parcel: FirebaseFirestore.DocumentData): number {
  const weight = parcel.weight ?? 0;
  const quantity = parcel.quantity ?? 0;
  switch (parcel.category) {
    case 'VETEMENTS':
      return weight * (parcel.isUrgent ? CLOTHING_PRICE_PER_KG_URGENT : CLOTHING_PRICE_PER_KG_STANDARD);
    case 'TELEPHONE':
      return PHONE_FLAT_RATE;
    case 'MEDICAMENT':
      return quantity * MEDICATION_PRICE_PER_BOX;
    case 'AUTRE':
      // Prix libre (saisie manuelle) : on se contente d'appliquer le
      // plancher anti-fraude, on ne peut pas "recalculer" un prix manuel.
      return Math.max(parcel.price ?? 0, MINIMUM_PARCEL_PRICE);
    default:
      return parcel.price ?? 0;
  }
}

export const validateParcelPrice = onDocumentCreated('parcels/{parcelId}', async (event) => {
  const snap = event.data;
  if (!snap) return;
  const parcel = snap.data();

  // Seuls les colis SORTANT créés par un agent transitent par le prix
  // "grille" calculable côté serveur (les imports ENTRANT sont saisis
  // directement par l'administration, donc déjà de confiance).
  if (parcel.direction !== 'SORTANT') return;

  const expectedPrice = serverCalculatedPrice(parcel);
  const clientPrice = parcel.price ?? 0;
  const isSuspicious = parcel.category !== 'AUTRE' && Math.abs(expectedPrice - clientPrice) > 0.01;

  if (!isSuspicious) return;

  const commissionRate = parcel.agentCommission && clientPrice ? parcel.agentCommission / clientPrice : 0.1;
  await snap.ref.update({
    price: expectedPrice,
    agentCommission: expectedPrice * commissionRate,
    updatedAt: Date.now(),
  });

  await admin.firestore().collection('auditLogs').add({
    timestamp: Date.now(),
    userId: 'system',
    userName: 'Anti-Fraude',
    userRole: 'ADMIN',
    action: 'CORRECTION_PRIX',
    details: `Prix du colis ${parcel.trackingNumber} corrigé de ${clientPrice.toFixed(2)}€ à ${expectedPrice.toFixed(2)}€ (incohérence détectée).`,
    targetId: event.params.parcelId,
  });
});
