"use client"

// TODO-FIREBASE: c'est le "vrai" DataContext qui remplace `mock-data.ts`.
// Chaque collection est synchronisée en temps réel via onSnapshot(), et
// chaque action métier écrit directement dans Firestore au lieu de faire
// `setState(prev => ...)`. Voir /docs/DATA_MODEL.md pour la correspondance
// type <-> collection, et /firestore.rules pour qui a le droit de faire quoi
// (les abonnements ci-dessous sont volontairement alignés sur ces règles :
// pas de requête large qu'un rôle n'a pas le droit de lire).

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '@/lib/firebase';
import { useAuth } from './AuthContext';
import {
  AuditLog,
  CustomsManifest,
  Expense,
  ExpenseCategory,
  Parcel,
  ParcelCategory,
  Remittance,
  UserProfile,
  UserRole,
} from '@/lib/types';
import { calculateCommission, calculateParcelPrice, isPriceValid } from '@/lib/pricing';

interface CreateOutgoingParcelInput {
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  destination: string;
  category: ParcelCategory;
  weight?: number;
  quantity?: number;
  manualPrice?: number;
  isUrgent: boolean;
  notes?: string;
}

interface CreateIncomingParcelInput {
  senderName: string;
  receiverName: string;
  receiverPhone: string;
  price: number;
  agentId: string;
}

interface CreateUserAccountInput {
  displayName: string;
  email: string;
  role: UserRole;
  storeName?: string;
  commissionRate?: number;
}

interface DataContextValue {
  loading: boolean;
  parcels: Parcel[];
  users: UserProfile[];
  remittances: Remittance[];
  expenses: Expense[];
  manifests: CustomsManifest[];
  auditLogs: AuditLog[];

  // Colis
  createOutgoingParcel: (input: CreateOutgoingParcelInput) => Promise<Parcel>;
  createIncomingParcel: (input: CreateIncomingParcelInput) => Promise<Parcel>;
  cancelParcel: (parcelId: string) => Promise<void>;
  deliverToClient: (parcelId: string) => Promise<void>;
  collectParcelFromAgent: (parcelId: string) => Promise<void>;
  takeParcelForDistribution: (parcelId: string) => Promise<void>;
  reportParcelIssue: (parcelId: string, reason: string, location: string) => Promise<void>;

  // Reversements (agent/livreur -> siège)
  remitParcelsToAdmin: (params: {
    toAdminId: string;
    parcelIds: string[];
    /** Statut appliqué aux colis remis une fois le dépôt physique effectué. */
    nextStatus: Parcel['status'];
  }) => Promise<void>;
  validateRemittance: (remittanceId: string) => Promise<void>;

  // Finances / douane (admin)
  addExpense: (input: { category: ExpenseCategory; description: string; amount: number }) => Promise<void>;
  generateManifest: (input: {
    parcelIds: string[];
    totalWeight: number;
    totalValue: number;
    period: CustomsManifest['period'];
  }) => Promise<void>;

  // Comptes (admin)
  createUserAccount: (input: CreateUserAccountInput) => Promise<{ temporaryPassword: string }>;
  toggleUserActive: (uid: string, active: boolean) => Promise<void>;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [remittances, setRemittances] = useState<Remittance[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [manifests, setManifests] = useState<CustomsManifest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // ---------------------------------------------------------------------
  // Abonnements temps réel. Volontairement calqués sur firestore.rules :
  // on ne lance jamais une requête qu'un rôle n'a pas le droit de lire,
  // pour éviter des erreurs "permission-denied" en boucle dans la console.
  // ---------------------------------------------------------------------
  useEffect(() => {
    if (!profile) {
      setParcels([]);
      setUsers([]);
      setRemittances([]);
      setExpenses([]);
      setManifests([]);
      setAuditLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribes: Unsubscribe[] = [];

    // parcels — lisible par tout le monde une fois connecté.
    unsubscribes.push(
      onSnapshot(collection(db, 'parcels'), (snap) => {
        setParcels(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Parcel)));
      })
    );

    // users — lisible par tout le monde une fois connecté (nécessaire pour
    // les sélecteurs "choisir un admin", "choisir un magasin"...).
    unsubscribes.push(
      onSnapshot(collection(db, 'users'), (snap) => {
        setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserProfile)));
      })
    );

    // remittances — admin/opérateur voient tout, agent/livreur uniquement
    // les leurs (voir firestore.rules : la requête doit être filtrée côté
    // client pour matcher exactement ce que la règle autorise).
    const remittancesQuery =
      profile.role === 'ADMIN' || profile.role === 'OPERATOR'
        ? query(collection(db, 'remittances'), orderBy('timestamp', 'desc'))
        : query(
            collection(db, 'remittances'),
            where('fromUserId', '==', profile.uid),
            orderBy('timestamp', 'desc')
          );
    unsubscribes.push(
      onSnapshot(remittancesQuery, (snap) => {
        setRemittances(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Remittance)));
      })
    );

    // expenses / manifests / auditLogs — réservés à l'administration.
    if (profile.role === 'ADMIN') {
      unsubscribes.push(
        onSnapshot(query(collection(db, 'expenses'), orderBy('timestamp', 'desc')), (snap) => {
          setExpenses(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Expense)));
        })
      );
      unsubscribes.push(
        onSnapshot(query(collection(db, 'manifests'), orderBy('createdAt', 'desc')), (snap) => {
          setManifests(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomsManifest)));
        })
      );
      unsubscribes.push(
        onSnapshot(query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc')), (snap) => {
          setAuditLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLog)));
        })
      );
    }

    setLoading(false);
    return () => unsubscribes.forEach((unsub) => unsub());
  }, [profile]);

  // ---------------------------------------------------------------------
  // Journal d'audit — append-only, une entrée par action métier notable.
  // ---------------------------------------------------------------------
  async function logAction(action: string, details: string, targetId?: string) {
    if (!profile) return;
    try {
      await addDoc(collection(db, 'auditLogs'), {
        timestamp: Date.now(),
        userId: profile.uid,
        userName: profile.displayName,
        userRole: profile.role,
        action,
        details,
        ...(targetId ? { targetId } : {}),
      });
    } catch {
      // L'audit ne doit jamais faire échouer l'action métier elle-même ;
      // une erreur ici (ex: hors-ligne) est volontairement avalée.
    }
  }

  // ---------------------------------------------------------------------
  // Colis
  // ---------------------------------------------------------------------
  async function createOutgoingParcel(input: CreateOutgoingParcelInput): Promise<Parcel> {
    if (!profile) throw new Error('Non authentifié.');

    const price = calculateParcelPrice({
      category: input.category,
      weight: input.weight,
      quantity: input.quantity,
      isUrgent: input.isUrgent,
      manualPrice: input.manualPrice,
    });

    if (!isPriceValid(input.category, price)) {
      throw new Error('Prix insuffisant (minimum 20.00 € requis, hors médicaments).');
    }

    const commission = calculateCommission(price, profile.commissionRate ?? 10);
    const now = Date.now();

    const trackingNumber = `SP-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const newParcel: Omit<Parcel, 'id'> = {
      trackingNumber,
      senderName: input.senderName,
      senderPhone: input.senderPhone,
      receiverName: input.receiverName,
      receiverPhone: input.receiverPhone,
      destination: input.destination,
      category: input.category,
      weight: input.weight,
      quantity: input.quantity,
      price,
      direction: 'SORTANT',
      agentId: profile.uid,
      agentName: profile.storeName || 'Magasin',
      agentCommission: commission,
      status: 'EN_ATTENTE',
      isUrgent: input.isUrgent,
      createdAt: now,
      updatedAt: now,
      notes: input.notes,
    };

    // TODO-FIREBASE (DATA_MODEL.md, section "parcels") : le tracking number
    // sert directement d'ID de document -> lookup public en O(1) pour
    // /track (voir firestore.rules : `allow get: if true`), sans requête
    // `where(...)` qui nécessiterait, elle, d'être connecté.
    await setDoc(doc(db, 'parcels', trackingNumber), newParcel);
    await logAction('CREATION_COLIS', `Création du colis ${trackingNumber}`, trackingNumber);
    return { id: trackingNumber, ...newParcel };
  }

  async function createIncomingParcel(input: CreateIncomingParcelInput): Promise<Parcel> {
    if (!profile) throw new Error('Non authentifié.');
    const agent = users.find((u) => u.uid === input.agentId);
    const now = Date.now();

    const trackingNumber = `SP-IN-${Math.floor(100000 + Math.random() * 900000)}`;
    const newParcel: Omit<Parcel, 'id'> = {
      trackingNumber,
      senderName: input.senderName,
      senderPhone: 'International',
      receiverName: input.receiverName,
      receiverPhone: input.receiverPhone,
      destination: 'Siège -> ' + (agent?.storeName || 'Magasin'),
      category: 'AUTRE',
      price: input.price,
      direction: 'ENTRANT',
      agentId: input.agentId,
      agentName: agent?.storeName || 'Magasin Inconnu',
      agentCommission: calculateCommission(input.price, agent?.commissionRate ?? 10),
      status: 'EN_ATTENTE',
      isUrgent: false,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(db, 'parcels', trackingNumber), newParcel);
    await logAction('CREATION_IMPORT', `Import créé ${trackingNumber}`, trackingNumber);
    return { id: trackingNumber, ...newParcel };
  }

  async function cancelParcel(parcelId: string): Promise<void> {
    await updateDoc(doc(db, 'parcels', parcelId), { status: 'ANNULE', updatedAt: Date.now() });
    await logAction('ANNULATION_COLIS', `Colis ${parcelId} annulé`, parcelId);
  }

  async function deliverToClient(parcelId: string): Promise<void> {
    await updateDoc(doc(db, 'parcels', parcelId), { status: 'LIVRE', updatedAt: Date.now() });
    await logAction('LIVRAISON_CLIENT', `Colis ${parcelId} livré au client final`, parcelId);
  }

  async function collectParcelFromAgent(parcelId: string): Promise<void> {
    if (!profile) throw new Error('Non authentifié.');
    await updateDoc(doc(db, 'parcels', parcelId), {
      livreurId: profile.uid,
      livreurName: profile.displayName,
      status: 'RECUPERE',
      updatedAt: Date.now(),
    });
    await logAction('COLLECTE', `Colis ${parcelId} collecté auprès du magasin`, parcelId);
  }

  async function takeParcelForDistribution(parcelId: string): Promise<void> {
    if (!profile) throw new Error('Non authentifié.');
    await updateDoc(doc(db, 'parcels', parcelId), {
      livreurId: profile.uid,
      livreurName: profile.displayName,
      status: 'EN_TRANSIT',
      updatedAt: Date.now(),
    });
    await logAction('PRISE_DISTRIBUTION', `Colis ${parcelId} pris en charge pour distribution`, parcelId);
  }

  async function reportParcelIssue(parcelId: string, reason: string, location: string): Promise<void> {
    await updateDoc(doc(db, 'parcels', parcelId), {
      issueReason: reason,
      currentLocation: location,
      updatedAt: Date.now(),
    });
    await logAction('SIGNALEMENT_INCIDENT', `Incident sur colis ${parcelId} : ${reason}`, parcelId);
  }

  // ---------------------------------------------------------------------
  // Reversements — écriture atomique reversement + colis associés.
  // TODO-FIREBASE (DATA_MODEL.md, notes de migration #2) : c'est l'exemple
  // typique d'action qui touche plusieurs documents à la fois, d'où la
  // transaction plutôt que deux écritures séparées.
  // ---------------------------------------------------------------------
  async function remitParcelsToAdmin(params: {
    toAdminId: string;
    parcelIds: string[];
    nextStatus: Parcel['status'];
  }): Promise<void> {
    if (!profile) throw new Error('Non authentifié.');
    const toAdmin = users.find((u) => u.uid === params.toAdminId);
    const selected = parcels.filter((p) => params.parcelIds.includes(p.id));
    const amount = selected.reduce((acc, p) => acc + (p.price - (p.agentCommission || 0)), 0);

    await runTransaction(db, async (tx) => {
      const remittanceRef = doc(collection(db, 'remittances'));
      const remittance: Omit<Remittance, 'id'> = {
        fromUserId: profile.uid,
        fromUserName: profile.displayName,
        fromUserRole: profile.role,
        toAdminId: params.toAdminId,
        toAdminName: toAdmin?.displayName || '',
        amount,
        parcelIds: params.parcelIds,
        status: 'PENDING',
        timestamp: Date.now(),
      };
      tx.set(remittanceRef, remittance);

      for (const parcelId of params.parcelIds) {
        tx.update(doc(db, 'parcels', parcelId), {
          status: params.nextStatus,
          updatedAt: Date.now(),
        });
      }
    });

    await logAction(
      'DEPOT_SIEGE',
      `Dépôt de ${params.parcelIds.length} colis (${amount.toFixed(2)} €) auprès de ${toAdmin?.displayName || params.toAdminId}`
    );
  }

  async function validateRemittance(remittanceId: string): Promise<void> {
    if (!profile) throw new Error('Non authentifié.');
    await updateDoc(doc(db, 'remittances', remittanceId), {
      status: 'VALIDATED',
      validatedAt: Date.now(),
      toAdminName: profile.displayName,
    });
    await logAction('VALIDATION_REVERSEMENT', `Reversement ${remittanceId} validé`, remittanceId);
  }

  // ---------------------------------------------------------------------
  // Finances / douane
  // ---------------------------------------------------------------------
  async function addExpense(input: { category: ExpenseCategory; description: string; amount: number }): Promise<void> {
    await addDoc(collection(db, 'expenses'), {
      category: input.category,
      description: input.description,
      amount: input.amount,
      timestamp: Date.now(),
    });
    await logAction('AJOUT_FRAIS', `Frais ajouté : ${input.description} (${input.amount.toFixed(2)} €)`);
  }

  async function generateManifest(input: {
    parcelIds: string[];
    totalWeight: number;
    totalValue: number;
    period: CustomsManifest['period'];
  }): Promise<void> {
    if (!profile) throw new Error('Non authentifié.');
    const manifestNumber = `MAN-${new Date().getFullYear()}-${String(manifests.length + 1).padStart(3, '0')}`;
    const ref = await addDoc(collection(db, 'manifests'), {
      manifestNumber,
      parcelIds: input.parcelIds,
      totalWeight: input.totalWeight,
      totalValue: input.totalValue,
      status: 'VALIDE',
      createdAt: Date.now(),
      period: input.period,
      createdBy: profile.displayName,
    });
    await logAction('GENERATION_MANIFESTE', `Manifeste ${manifestNumber} généré (${input.parcelIds.length} colis)`, ref.id);
  }

  // ---------------------------------------------------------------------
  // Comptes utilisateurs
  // TODO-FIREBASE : la création d'un compte Auth pour QUELQU'UN D'AUTRE ne
  // peut pas se faire avec le SDK client (cela déconnecterait l'admin et
  // connecterait le navigateur en tant que nouvel utilisateur). Il FAUT
  // passer par une Cloud Function callable qui utilise firebase-admin.
  // Voir /functions/src/index.ts (fonction `createUserAccount`).
  // ---------------------------------------------------------------------
  async function createUserAccount(input: CreateUserAccountInput): Promise<{ temporaryPassword: string }> {
    const call = httpsCallable<CreateUserAccountInput, { temporaryPassword: string }>(
      functions,
      'createUserAccount'
    );
    const result = await call(input);
    await logAction('CREATION_COMPTE', `Compte créé pour ${input.displayName} (${input.role})`);
    return result.data;
  }

  async function toggleUserActive(uid: string, active: boolean): Promise<void> {
    await updateDoc(doc(db, 'users', uid), { active });
    await logAction(active ? 'REACTIVATION_COMPTE' : 'DESACTIVATION_COMPTE', `Compte ${uid}`, uid);
  }

  const value = useMemo<DataContextValue>(
    () => ({
      loading,
      parcels,
      users,
      remittances,
      expenses,
      manifests,
      auditLogs,
      createOutgoingParcel,
      createIncomingParcel,
      cancelParcel,
      deliverToClient,
      collectParcelFromAgent,
      takeParcelForDistribution,
      reportParcelIssue,
      remitParcelsToAdmin,
      validateRemittance,
      addExpense,
      generateManifest,
      createUserAccount,
      toggleUserActive,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loading, parcels, users, remittances, expenses, manifests, auditLogs, profile]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData doit être utilisé à l\'intérieur de <DataProvider>');
  return ctx;
}
