# MIGRATION_NOTES — Branchement Firebase (session du 05/07/2026)

Ce document résume ce qui a été fait pour brancher Firebase sur ce projet, et
surtout les **décisions d'interprétation** prises là où le prototype original
laissait des zones grises. À relire avant mise en production : ce sont des
choix raisonnables, pas des vérités métier absolues.

## 1. Ce qui a été ajouté

- `src/lib/firebase.ts` — initialisation du SDK (Auth, Firestore, Functions).
- `src/context/AuthContext.tsx` — remplace l'ancien `/login` sans mot de passe
  par un vrai `signInWithEmailAndPassword`, synchronisé en temps réel avec
  `users/{uid}` (rôle, `active`...).
- `src/context/DataContext.tsx` — remplace entièrement `mock-data.ts` comme
  source de données ; chaque action métier écrit dans Firestore.
- `src/components/shared/RouteGuard.tsx` — protection de page côté client
  (redirige vers `/login` ou le bon dashboard selon le rôle).
- `src/lib/pricing.ts` — grille tarifaire centralisée (déjà en grande partie
  présente dans `agent/create/page.tsx`, extraite ici).
- `firestore.rules` + `firestore.indexes.json` + `firebase.json` — sécurité
  et configuration du projet Firebase.
- `functions/` — deux Cloud Functions :
  - `createUserAccount` : seule façon correcte de créer un compte pour
    quelqu'un d'autre (le SDK client aurait déconnecté l'admin).
  - `validateParcelPrice` : recalcule le prix d'un colis SORTANT à la
    création et corrige silencieusement toute incohérence (anti-fraude
    serveur, cf. le commentaire en tête de `src/lib/pricing.ts`).
- Toutes les pages (`src/app/dashboard/**`, `/login`, `/track`) ont été
  reconnectées à `AuthContext`/`DataContext` à la place de `mock-data.ts`.

`mock-data.ts` n'est plus utilisé par l'application ; il ne sert plus qu'à
ré-alimenter l'émulateur Firestore en local si besoin.

## 2. Champ ajouté au modèle de données

`UserProfile.active: boolean` — n'existait pas dans `types.ts` d'origine. Il
est nécessaire pour désactiver un compte (bouton ajouté dans
`/dashboard/admin/users`) et est déjà lu par les Firestore Security Rules
(`isActive()`).

## 3. Fonctionnalités qui manquaient et ont été complétées

Le prototype original ne permettait pas au livreur de réellement prendre en
charge un colis (pas de bouton "collecter" — `myCurrentTasks` restait vide en
dehors des données de seed). Deux actions ont été ajoutées dans
`/dashboard/livreur` :
- **Collecter** un colis SORTANT chez un agent (`collectParcelFromAgent`) :
  assigne le livreur, statut → `RECUPERE`.
- **Prendre en charge** un colis ENTRANT pour distribution
  (`takeParcelForDistribution`) : assigne le livreur, statut → `EN_TRANSIT`.

Sans ça, aucun colis n'aurait jamais pu être reversé ni livré une fois
Firebase branché.

## 4. Reversements (remittances) — flux retenu

Le composant `Remittance` existait dans `types.ts`/`mock-data.ts` mais
**n'était jamais réellement créé** par l'UI (le bouton "Dépôt Siège" ne
faisait qu'un `setTimeout` + changement de statut local, sans toucher à
`mockRemittances`). Le flux suivant a été implémenté :

1. **Agent** — "Dépôt Siège" : crée un `Remittance` (`PENDING`) et fait
   passer les colis sélectionnés à `RECUPERE`, en une transaction Firestore
   (`remitParcelsToAdmin`, `nextStatus: 'RECUPERE'`).
2. **Livreur** — "Reversement Siège" : même mécanisme, mais les colis
   sélectionnés passent à `EN_TRANSIT` (`nextStatus: 'EN_TRANSIT'`) ; les
   colis non sélectionnés restent assignés au livreur avec un incident
   tracé (`issueReason`/`currentLocation`, déjà présents dans `types.ts`
   mais jusqu'ici jamais persistés).
3. **Admin/Opérateur** — Centre de Validation : valide le `Remittance`
   (`VALIDATED` + `validatedAt`). Les colis ne sont pas re-touchés à cette
   étape (déjà mis à jour à l'étape 1/2).

**À vérifier avec vous** : est-ce que "livreur remet au siège" doit vraiment
faire passer les colis à `EN_TRANSIT` plutôt qu'à un autre statut (ex: retour
à l'agent, ou distribution finale) ? C'est l'hypothèse la plus cohérente avec
le reste du modèle, mais c'est un point métier que le prototype ne précisait
pas.

## 5. Tracking number = ID de document Firestore

Recommandation de `DATA_MODEL.md` appliquée : `parcels/{trackingNumber}` au
lieu d'un ID auto-généré. Ça permet à `/track` (page publique) de faire un
`getDoc` direct, autorisé par `firestore.rules` (`allow get: if true`), sans
jamais avoir besoin de lister toute la collection publiquement.

## 6. Création de comptes utilisateurs

`createUserAccount` (Cloud Function) génère un mot de passe temporaire
aléatoire, affiché une seule fois à l'admin dans l'interface (bouton copier).
À terme, il serait plus propre de plutôt envoyer un email
"définissez votre mot de passe" via `sendPasswordResetEmail` — non implémenté
ici pour rester dans le périmètre du branchement Firebase (ça nécessiterait
de configurer un provider d'emails).

**Bootstrap** : cette fonction refuse d'agir tant que l'appelant n'a pas déjà
le Custom Claim `role: ADMIN`. Pour créer le tout premier compte admin,
positionner son claim manuellement une fois (voir commentaire dans
`functions/src/index.ts`).

## 7. Ce qui reste à faire avant la mise en production

- Créer le projet Firebase réel, remplir `.env.local` (voir
  `.env.local.example`).
- `firebase deploy --only firestore:rules,firestore:indexes,functions`.
- Bootstrap du premier compte admin (Custom Claim manuel).
- Tester le tout avec l'émulateur (`firebase emulators:start`) avant de
  toucher au projet réel.
- Revoir la section 4 (flux de reversement) avec l'équipe métier.
- `npm run build` a été validé avec des valeurs `NEXT_PUBLIC_FIREBASE_*`
  factices : refaire un build avec les vraies valeurs avant déploiement.
