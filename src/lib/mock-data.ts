// TODO-FIREBASE: ce fichier n'est plus utilisé par l'application (qui lit
// désormais Firestore via src/context/DataContext.tsx). Il ne sert plus
// qu'à SEED l'émulateur Firestore en développement local — voir
// `firebase emulators:start` puis un script d'import, ou copier ces objets
// à la main dans l'onglet Firestore de l'émulateur.
import { Parcel, UserProfile, AuditLog, Expense, Remittance, CustomsManifest } from './types';

export const mockUsers: UserProfile[] = [
  {
    uid: 'admin-1',
    email: 'admin@secureparcel.com',
    displayName: 'Admin Principal',
    role: 'ADMIN',
    active: true,
    createdAt: Date.now(),
  },
  {
    uid: 'op-1',
    email: 'operator@secureparcel.com',
    displayName: 'Sophie Opérateur',
    role: 'OPERATOR',
    active: true,
    createdAt: Date.now(),
  },
  {
    uid: 'agent-1',
    email: 'magasin.centre@secureparcel.com',
    displayName: 'Jean Agent',
    role: 'AGENT',
    storeName: 'Secure Shop Centre',
    commissionRate: 10,
    active: true,
    createdAt: Date.now(),
  },
  {
    uid: 'livreur-1',
    email: 'livreur.rapide@secureparcel.com',
    displayName: 'Marc Livreur',
    role: 'LIVREUR',
    active: true,
    createdAt: Date.now(),
  },
];

export const mockParcels: Parcel[] = [
  {
    id: 'p-1',
    trackingNumber: 'SP-12345678',
    senderName: 'Alice Dubois',
    senderPhone: '0612345678',
    receiverName: 'Bob Martin',
    receiverPhone: '0712345678',
    destination: 'Paris, France',
    category: 'VETEMENTS',
    weight: 4.5,
    price: 45.00,
    direction: 'SORTANT',
    agentId: 'agent-1',
    agentName: 'Secure Shop Centre',
    agentCommission: 4.50,
    status: 'EN_ATTENTE',
    isUrgent: true,
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 3600000,
  },
  {
    id: 'p-2',
    trackingNumber: 'SP-87654321',
    senderName: 'Charlie Brown',
    senderPhone: '0688776655',
    receiverName: 'Diana Ross',
    receiverPhone: '0711223344',
    destination: 'Lyon, France',
    category: 'TELEPHONE',
    price: 35.00,
    direction: 'SORTANT',
    agentId: 'agent-1',
    agentName: 'Secure Shop Centre',
    agentCommission: 3.50,
    livreurId: 'livreur-1',
    livreurName: 'Marc Livreur',
    status: 'RECUPERE',
    isUrgent: false,
    createdAt: Date.now() - 7200000,
    updatedAt: Date.now() - 1800000,
  },
  {
    id: 'p-3',
    trackingNumber: 'SP-99999999',
    senderName: 'Exportateur USA',
    senderPhone: '+1 555 123',
    receiverName: 'Client Local',
    receiverPhone: '0600000001',
    destination: 'Quartier Nord',
    category: 'VETEMENTS',
    weight: 10.0,
    price: 60.00,
    direction: 'ENTRANT',
    agentId: 'agent-1',
    agentName: 'Secure Shop Centre',
    agentCommission: 6.00,
    status: 'EN_ATTENTE',
    isUrgent: false,
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  }
];

export const mockExpenses: Expense[] = [
  {
    id: 'e-1',
    category: 'TRANSPORT',
    description: 'Billet avion Paris-Dakar (Colis urgents)',
    amount: 150.00,
    timestamp: Date.now() - 172800000,
  },
  {
    id: 'e-2',
    category: 'CARBURANT',
    description: 'Plein essence utilitaire tournée Nord',
    amount: 85.50,
    timestamp: Date.now() - 86400000,
  }
];

export const mockAuditLogs: AuditLog[] = [
  {
    id: 'log-1',
    timestamp: Date.now() - 4000000,
    userId: 'agent-1',
    userName: 'Jean Agent',
    userRole: 'AGENT',
    action: 'CREATION_COLIS',
    details: 'Création du colis SP-12345678',
    targetId: 'p-1',
  }
];

export const mockRemittances: Remittance[] = [
  {
    id: 'rem-1',
    fromUserId: 'agent-1',
    fromUserName: 'Jean Agent',
    fromUserRole: 'AGENT',
    toAdminId: 'admin-1',
    toAdminName: 'Admin Principal',
    amount: 40.50,
    parcelIds: ['p-1'],
    status: 'PENDING',
    timestamp: Date.now() - 1800000,
  }
];

export const mockManifests: CustomsManifest[] = [
  {
    id: 'man-1',
    manifestNumber: 'MAN-2024-001',
    parcelIds: ['p-1', 'p-2'],
    totalWeight: 14.5,
    totalValue: 80.00,
    status: 'VALIDE',
    createdAt: Date.now() - 604800000,
    period: 'HEBDOMADAIRE',
    createdBy: 'Admin Principal'
  }
];