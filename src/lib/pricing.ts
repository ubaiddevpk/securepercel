import { ParcelCategory } from './types';

// ============================================================================
// ANTI-FRAUDE — LIRE AVANT DE MODIFIER
//
// Ce fichier calcule le prix côté NAVIGATEUR, pour un affichage instantané
// pendant la saisie (UX). Mais un agent malveillant pourrait modifier ce
// code côté client (devtools, requête réseau falsifiée) et envoyer à
// Firestore un prix arbitraire (ex: 0.01€) pour toucher quand même sa
// commission ou faire perdre de l'argent au réseau.
//
// TODO-FIREBASE (obligatoire avant mise en production) : ne JAMAIS faire
// confiance à `parcel.price` tel qu'envoyé par le client. Deux options,
// combinables :
//   1. Cloud Function `onCreate` sur `parcels/{id}` (voir /functions) qui
//      recalcule le prix attendu avec exactement la même logique que
//      `calculateParcelPrice` ci-dessous, et corrige/supprime le document
//      si le prix envoyé s'écarte du prix attendu.
//   2. Cloud Function HTTPS *callable* `calculateParcelPrice` appelée par
//      le formulaire de création juste avant l'écriture Firestore, pour ne
//      jamais laisser le client décider seul du prix final.
// Ce fichier reste la SEULE source de vérité de la grille tarifaire : les
// deux Cloud Functions doivent réutiliser (ou dupliquer à l'identique)
// exactement ce calcul, pas une variante.
// ============================================================================

export const MINIMUM_PARCEL_PRICE = 20;
export const PHONE_FLAT_RATE = 35;
export const MEDICATION_PRICE_PER_BOX = 5;
export const CLOTHING_PRICE_PER_KG_STANDARD = 10;
export const CLOTHING_PRICE_PER_KG_URGENT = 20;

export interface PriceInput {
  category: ParcelCategory;
  weight?: number;
  quantity?: number;
  isUrgent?: boolean;
  /** Uniquement pour category === 'AUTRE' : saisie manuelle par l'agent. */
  manualPrice?: number;
}

/**
 * Calcule le prix d'un colis à partir de sa catégorie. Logique identique
 * quel que soit l'appelant (formulaire agent, import admin, future Cloud
 * Function) : NE PAS dupliquer cette logique ailleurs, importer cette
 * fonction.
 */
export function calculateParcelPrice(input: PriceInput): number {
  const weight = input.weight ?? 0;
  const quantity = input.quantity ?? 0;

  switch (input.category) {
    case 'VETEMENTS':
      return weight * (input.isUrgent ? CLOTHING_PRICE_PER_KG_URGENT : CLOTHING_PRICE_PER_KG_STANDARD);
    case 'TELEPHONE':
      return PHONE_FLAT_RATE;
    case 'MEDICAMENT':
      return quantity * MEDICATION_PRICE_PER_BOX;
    case 'AUTRE':
      return input.manualPrice ?? 0;
    default:
      return 0;
  }
}

/**
 * Règle anti-fraude : tout colis (hors médicaments, vendus à l'unité) doit
 * dépasser un prix plancher pour rester rentable une fois le transport et
 * les commissions déduits.
 */
export function isPriceValid(category: ParcelCategory, price: number): boolean {
  if (category === 'MEDICAMENT') return price > 0;
  return price >= MINIMUM_PARCEL_PRICE;
}

/** Commission de l'agent sur un prix donné, selon son taux personnel (%). */
export function calculateCommission(price: number, commissionRatePercent: number): number {
  return price * commissionRatePercent / 100;
}
