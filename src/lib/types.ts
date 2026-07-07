export type UserRole = 'ADMIN' | 'AGENT' | 'LIVREUR' | 'OPERATOR';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  storeName?: string;
  commissionRate?: number; // percentage
  // TODO-FIREBASE: lu et écrit par les Firestore Security Rules (isActive()).
  // Un compte désactivé (active: false) ne peut plus créer/modifier de données,
  // même s'il reste techniquement capable de se connecter via Firebase Auth.
  active: boolean;
  createdAt: number;
}

export type ParcelStatus = 'EN_ATTENTE' | 'RECUPERE' | 'EN_TRANSIT' | 'LIVRE' | 'ANNULE';
export type ParcelDirection = 'SORTANT' | 'ENTRANT';
export type ParcelCategory = 'VETEMENTS' | 'TELEPHONE' | 'MEDICAMENT' | 'AUTRE';

export interface Parcel {
  id: string;
  trackingNumber: string;
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  destination: string;
  price: number;
  direction: ParcelDirection;
  category: ParcelCategory;
  weight?: number;
  quantity?: number;
  agentId: string; // Origin for SORTANT, Destination for ENTRANT
  agentName: string;
  agentCommission: number;
  livreurId?: string;
  livreurName?: string;
  status: ParcelStatus;
  isUrgent: boolean;
  createdAt: number;
  updatedAt: number;
  notes?: string;
  issueReason?: string;
  currentLocation?: string;
}

export type ExpenseCategory = 'TRANSPORT' | 'CARBURANT' | 'COMMISSION_LIVREUR' | 'AUTRE';

export interface Expense {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  timestamp: number;
}

export interface AuditLog {
  id: string;
  timestamp: number;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
  targetId?: string;
}

export type RemittanceStatus = 'PENDING' | 'VALIDATED' | 'REJECTED';

export interface Remittance {
  id: string;
  fromUserId: string;
  fromUserName: string;
  fromUserRole: UserRole;
  toAdminId: string;
  toAdminName: string;
  amount: number;
  parcelIds: string[];
  status: RemittanceStatus;
  timestamp: number;
  validatedAt?: number;
}

export type ManifestStatus = 'BROUILLON' | 'VALIDE' | 'EXPEDIE';

export interface CustomsManifest {
  id: string;
  manifestNumber: string;
  parcelIds: string[];
  totalWeight: number;
  totalValue: number;
  status: ManifestStatus;
  createdAt: number;
  period: 'HEBDOMADAIRE' | 'TRIMESTRIEL' | 'PONCTUEL';
  createdBy: string;
}