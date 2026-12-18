# APSBEC — Cahier des charges et prompts Cursor

Version du 17/12/2026 — Henri Mill, président de l’APSBEC

## Contexte et périmètre

L’outil web **apsbec.org** gère les environ 200 membres de l’APSBEC : inscriptions annuelles, mensualités, cotisations exceptionnelles, dépenses et caisse. Il produit des listes à copier dans le groupe WhatsApp de l’association. Il est pensé d’abord pour le téléphone : chaque écran se lit et se manipule d’une main sur un écran de 360 px.

**Dans le périmètre**

- Inscription des membres par un lien public partagé dans le groupe WhatsApp, validation par le trésorier.
- Inscription annuelle (5 000 FCFA par défaut) et mensualité (2 000 FCFA par défaut), montants réglables par l’admin.
- Saisie des versements en espèces ou Mobile Money par le trésorier, avec imputation automatique.
- Reçu texte envoyé au membre par un lien WhatsApp pré-rempli.
- Cotisations exceptionnelles : tenues, événements, décès, collectes.
- Dépenses avec justificatif photo, validation par le président, solde de caisse.
- Deux listes WhatsApp en texte : état des cotisations, et état d’une cotisation exceptionnelle.
- Espace membre : consultation de sa situation par téléphone et code PIN.
- Carnet de mesures personnel (poids, taille, tour de taille) avec courbe d’évolution ; partage WhatsApp volontaire du résumé texte. Invisible au bureau.

**Hors périmètre (version 1)**

- Paiement en ligne automatique (API MTN ou Orange Money).
- Envoi automatique de messages WhatsApp ou SMS : l’outil prépare le texte, l’humain l’envoie.
- Application native : c’est une application web installable sur l’écran d’accueil (PWA).

## Rôles et droits d’accès

Six rôles. Un même compte peut cumuler plusieurs rôles (par exemple Président et Admin, ou Coach et Membre). Le personnel du bureau, les coachs et les membres se connectent tous avec leur numéro WhatsApp et un code PIN de 4 à 6 chiffres. Les rôles Admin, Trésorier et Président exigent un PIN de 6 chiffres. Un compte qui reçoit le rôle Coach a `cotisant = false` (il ne cotise pas) ; le retrait du rôle Coach remet `cotisant = true`.

| Action | Admin | Trésorier | Président | Bureau | Coach | Membre |
| --- | --- | --- | --- | --- | --- | --- |
| Modifier montants, jour limite, seuils | Oui | Non | Non | Non | Non | Non |
| Gérer les comptes du bureau et leurs rôles | Oui | Non | Non | Non | Non | Non |
| Valider ou refuser une inscription | Oui | Oui | Non | Non | Non | Non |
| Suspendre, réactiver, déclarer démission | Oui | Oui | Non | Non | Non | Non |
| Saisir un solde d’ouverture | Oui | Oui | Non | Non | Non | Non |
| Saisir ou annuler un versement | Non | Oui | Non | Non | Non | Non |
| Créer une cotisation exceptionnelle | Oui | Oui | Non | Non | Non | Non |
| Saisir une dépense | Non | Oui | Non | Non | Non | Non |
| Valider ou rejeter une dépense | Non | Non | Oui | Non | Non | Non |
| Générer les listes WhatsApp | Oui | Oui | Oui | Oui | Non | Non |
| Consulter tous les membres | Oui | Oui | Oui | Oui | Oui | Non |
| Consulter la caisse | Oui | Oui | Oui | Oui | Non | Non |
| Réinitialiser le PIN d’un membre | Oui | Oui | Non | Non | Non | Non |
| Voir sa propre situation et ses reçus | Oui | Oui | Oui | Oui | Oui | Oui |
| Gérer son carnet de mesures (personnel) | Oui | Oui | Oui | Oui | Oui | Oui |
| Consulter le journal d’audit | Oui | Non | Oui | Non | Non | Non |

Un trésorier qui saisit une dépense ne peut pas la valider, même s’il est aussi président : la validation exige un autre compte.

## Règles de gestion

Toute la situation d’un membre se déduit de deux listes : ses **échéances** (ce qu’il doit) et ses **versements** (ce qu’il a payé). Rien n’est stocké en dur. On recalcule tout le compte du membre à chaque changement : versement, annulation, suspension ou solde d’ouverture. Avec 200 membres, ce calcul est instantané.

### Paramètres réglables par l’admin

| Paramètre | Valeur par défaut | Règle |
| --- | --- | --- |
| Inscription annuelle | 5 000 FCFA | Historisée avec une date d’effet |
| Mensualité | 2 000 FCFA | Historisée avec une date d’effet |
| Jour limite de paiement du mois | 10 | Après ce jour, le mois en cours compte comme en retard |
| Seuil ❌ en retard | 2 mois | En dessous : ⚠️ |
| Nom de l’association, logo, numéro du groupe | APSBEC | Affichés sur les listes et reçus |

Un changement de tarif prend effet au plus tôt le 1er du mois suivant. Les mois passés gardent leur tarif. La mensualité d’un mois M est le tarif en vigueur au 1er de M. L’inscription d’une année Y est le tarif en vigueur au 1er janvier de Y, ou au mois d’adhésion pour un nouveau membre arrivé en cours d’année.

### Échéances d’un membre

- **Solde d’ouverture** : saisi une seule fois pour un ancien membre. Un montant positif est une dette, placée avant toute autre échéance. Un montant négatif est une avance, traitée comme un versement daté du mois d’adhésion dans l’outil. Elle suit donc l’ordre d’imputation habituel : inscription de l’année d’abord.
- **Inscription de l’année Y** : due en entier si le membre est actif au moins un mois de l’année Y. Elle est due dès janvier, ou dès le mois d’adhésion.
- **Mensualité du mois M** : due pour chaque mois à partir du mois d’adhésion, sauf les mois de suspension et les mois après la démission.
- **Mois d’adhésion** : le mois de la demande d’inscription. Le trésorier peut le corriger lors de la validation. Pour un ancien membre repris dans l’outil, le mois d’adhésion est janvier 2027 : tout ce qu’il devait avant est dans son solde d’ouverture.

### Statuts d’un membre

| Statut | Effet sur les échéances | Dans la liste WhatsApp |
| --- | --- | --- |
| En attente | Aucune échéance tant que non validé | Non |
| Actif | Échéances normales | Oui |
| Suspendu (du mois A au mois B) | Aucune mensualité de A à B. Pas d’inscription si suspendu toute l’année | Non |
| Démissionnaire (à partir du mois D) | Plus rien après D. Les dettes antérieures restent dues | Non |
| Refusé | Aucune | Non |

### Imputation d’un versement de cotisation

Un versement daté du jour V, dans l’année Y, se répartit dans cet ordre jusqu’à épuisement :

1. L’inscription de l’année Y, si elle est due et pas encore soldée.
2. Les dettes plus anciennes, de la plus ancienne à la plus récente : solde d’ouverture, inscriptions des années passées, puis mensualités jusqu’au mois en cours inclus.
3. L’avance : les mois suivants dans l’ordre. En passant à l’année Y+1, l’inscription Y+1 est servie avant janvier Y+1. Les mois de suspension connus sont sautés.

Une échéance peut être payée en partie. Un versement de 1 500 FCFA laisse un mois payé à 1 500 sur 2 000. Le moteur rejoue tous les versements non annulés, par date puis par ordre de saisie. Une annulation ou une nouvelle suspension redistribue donc les montants d’elle-même. Les cotisations exceptionnelles ont leurs propres versements, toujours ciblés : elles n’entrent jamais dans cet ordre.

### État à une date T

- **Mois échu** : un mois M est échu quand T a dépassé le jour limite de M. L’inscription de l’année suit la même règle que janvier, ou que le premier mois actif de l’année. Pour un nouveau membre, l’inscription et le mois d’adhésion deviennent échus quand le nombre de jours du jour limite est écoulé après la date d’adhésion (adhésion le 15 mars, jour limite 10 : échus le 25 mars).
- **Montant dû** : la somme des restes à payer sur les échéances échues.
- **Retard en mois** : le montant dû hors inscriptions, divisé par la mensualité en vigueur, arrondi au mois supérieur.
- **Avance en mois** : le nombre de mois futurs entièrement payés, plus un éventuel mois futur payé en partie.
- **Pastille** : ✅ si le montant dû est 0. ❌ si le retard atteint le seuil (2 mois par défaut). ⚠️ dans tous les autres cas, y compris une inscription impayée seule.

### Exemples chiffrés

Hypothèses de ces exemples : inscription 5 000, mensualité 2 000, jour limite le 10.

| Cas | Situation avant | Versement | Répartition | État après |
| --- | --- | --- | --- | --- |
| A. Ton exemple | 5 mars 2027 : payé jusqu’à décembre 2026, inscription 2027 non payée, janvier et février non payés | 10 000 le 5 mars | 5 000 inscription 2027 · 2 000 janvier · 2 000 février · 1 000 mars | ✅ à jour au 5 mars. Il reste 1 000 sur mars à payer avant le 10 mars |
| B. Avance sur l’année suivante | 20 octobre 2027 : à jour, octobre payé | 12 000 le 20 octobre | 2 000 novembre · 2 000 décembre · 5 000 inscription 2028 · 2 000 janvier 2028 · 1 000 février 2028 | ✅, avance de 3 mois et inscription 2028 payée |
| C. Ancien membre | Solde d’ouverture de 6 000 (dette 2026), inscription 2027 non payée | 7 000 le 20 janvier 2027 | 5 000 inscription 2027 · 2 000 solde d’ouverture | Dû 6 000 (4 000 d’ouverture et 2 000 de janvier) : ❌ 3 mois |
| D. Suspension | Suspendu de janvier à juin 2027, repris en juillet | Aucun au 15 juillet | Rien | Dû 7 000 (5 000 d’inscription 2027 et 2 000 de juillet) : ⚠️ 1 mois |
| E. Nouveau membre | Adhère le 15 mars 2027 | 9 000 le 15 mars | 5 000 inscription 2027 · 2 000 mars · 2 000 avril | ✅, avance d’un mois |
| F. Annulation | Cas E, puis le versement de 9 000 est annulé le 16 mars | Aucun | Rien | Au 1er avril : dû 7 000 (5 000 d’inscription et 2 000 de mars), avril pas encore échu : ⚠️ 1 mois |

## Parcours et écrans

Chaque écran est conçu pour un téléphone de 360 px de large, utilisé d’une main, souvent sur une connexion 3G lente. Le bureau (ordinateur) affiche les mêmes écrans, un peu plus larges.

### Principes d’interface

- Navigation par une barre d’onglets en bas de l’écran : 5 onglets au plus, selon le ou les rôles, le reste dans un menu « Plus ».
- Une action principale par écran, dans un gros bouton bas de page (au moins 48 px de haut).
- Montants saisis sur un pavé numérique (`inputmode="numeric"`), affichés avec séparateur de milliers : 10 000 FCFA.
- Recherche d’un membre par nom ou numéro, avec résultat dès la 2e lettre.
- Chaque action qui touche l’argent passe par un écran de confirmation qui montre la répartition calculée.
- Couleurs de l’APSBEC tirées du logo : vert `#279F14`, rouge `#ED1212`, jaune `#F9D500`, vert foncé `#005523`, texte `#231111`.
- Application installable sur l’écran d’accueil (PWA), avec l’icône du logo.
- Pages légères : pas de grosse bibliothèque côté client, chaque page sous 150 Ko de JavaScript.

### Onglets par rôle

| Rôle | Onglets en bas d’écran |
| --- | --- |
| Trésorier | Accueil · Membres · Encaisser · Caisse |
| Président | Accueil · Membres · Dépenses à valider · Listes |
| Admin | Accueil · Membres · Listes · Réglages |
| Bureau | Accueil · Membres · Listes |
| Coach | Membres |
| Membre | Ma situation · Mes reçus · Exceptionnelles · Mesures |

### Écrans

| N° | Écran | Qui | Contenu et actions |
| --- | --- | --- | --- |
| E1 | Inscription publique `/inscription` | Tout le monde | Logo, nom, prénom, WhatsApp (format +237), date de naissance, PIN choisi et confirmé, case de consentement. Refus si le numéro existe déjà. Message final : « Demande envoyée, le trésorier va la valider. » |
| E2 | Connexion `/connexion` | Tous | Numéro WhatsApp + PIN. Blocage 15 minutes après 5 échecs. Lien « PIN oublié ? Contactez le trésorier » |
| E3 | Accueil bureau | Bureau | Compteurs : membres actifs, à jour, ⚠️, ❌, demandes en attente, dépenses à valider. Solde de caisse. Encaissé ce mois |
| E4 | Demandes en attente | Trésorier, Admin | Carte par demande : nom, numéro, date. Boutons Valider (mois d’adhésion modifiable) et Refuser (motif) |
| E5 | Liste des membres | Bureau | Recherche, filtres (statut, pastille). Ligne : nom, pastille, montant dû |
| E6 | Fiche membre | Bureau | Identité, statut, pastille, montant dû, retard ou avance, grille des 12 mois de l’année (payé, partiel, dû, suspendu, futur), historique des versements. Actions : Encaisser, Suspendre, Réactiver, Démission, Solde d’ouverture, Réinitialiser le PIN |
| E7 | Encaisser `/encaisser` | Trésorier | Choix du membre, montant, mode (espèces ou Mobile Money + référence obligatoire), date (aujourd’hui par défaut). Aperçu de la répartition avant validation |
| E8 | Reçu | Trésorier | Texte du reçu affiché, boutons « Envoyer sur WhatsApp » et « Copier » |
| E9 | Annuler un versement | Trésorier | Motif obligatoire. Le versement reste visible, barré, avec le motif |
| E10 | Cotisations exceptionnelles | Trésorier, Admin | Liste et création : titre, type (fixe pour tous, fixe pour certains, libre), montant, date limite, membres concernés. Encaissement ciblé |
| E11 | Caisse | Trésorier | Solde, entrées et sorties du mois, liste des dépenses avec leur statut |
| E12 | Nouvelle dépense | Trésorier | Montant, catégorie, motif, photo du justificatif (appareil photo du téléphone), date. Statut « À valider » |
| E13 | Dépenses à valider | Président | Carte avec photo agrandissable. Valider ou Rejeter (motif) |
| E14 | Listes WhatsApp | Bureau | Choix : liste des cotisations ou liste d’une cotisation exceptionnelle. Aperçu du texte, bouton Copier, bouton Ouvrir WhatsApp |
| E15 | Réglages | Admin | Hub mobile vers sous-écrans : tarifs (date d’effet), paiement (jour limite, seuil ❌, trésorier), caisse, lien d’inscription, catégories, comptes du bureau et rôles, journal d’audit |
| E16 | Ma situation | Membre | Pastille, montant dû, grille des 12 mois, inscription de l’année payée ou non, bouton « Payer : contacter le trésorier » (lien WhatsApp) |
| E17 | Mes reçus | Membre | Liste de ses versements et le texte de chaque reçu |
| E18 | Mesures `/mesures` | Membre | Carnet personnel (poids, taille, tour de taille) : courbe d’évolution, saisie, historique, retrait. Données visibles uniquement par le membre. Partage WhatsApp volontaire du résumé texte |

## Formats WhatsApp

L’outil produit trois textes au format WhatsApp (`*gras*`, `_italique_`). Il ne les envoie pas : le bouton Copier les met dans le presse-papiers, et le bouton WhatsApp ouvre l’application avec le texte pré-rempli (`https://wa.me/<numéro>?text=<texte encodé>`, ou `https://wa.me/?text=` pour choisir le groupe).

### Liste des cotisations (groupe)

Membres actifs seulement, par ordre alphabétique du nom puis du prénom, numérotés. Le nom est en majuscules, le prénom en capitale initiale.

```
*APSBEC — État des cotisations*
_Au 12/03/2027 · Inscription 2027 : 5 000 · Mensualité : 2 000 FCFA_

✅ 112 à jour · ⚠️ 45 · ❌ 38

1. ✅ ABENA Paul — à jour · avance 2 mois · Inscr. 2027 ✅
2. ⚠️ BELLA Marie — doit 2 000 · retard 1 mois · Inscr. 2027 ✅
3. ⚠️ DJOMO Eric — doit 5 000 · à jour des mois · Inscr. 2027 ❌
4. ❌ ESSOMBA Jean — doit 11 000 · retard 3 mois · Inscr. 2027 ❌

_Pour payer : trésorier au +237 6XX XX XX XX_
_Votre situation : apsbec.org_
```

### Liste d’une cotisation exceptionnelle (groupe)

Une liste distincte par cotisation. Pour un montant fixe : les membres concernés, par ordre alphabétique. Pour une collecte libre : les contributeurs et leur montant, puis le total.

```
*APSBEC — Tenue officielle 2027*
_10 000 FCFA · Date limite : 31/03/2027_
_Collecté : 450 000 / 800 000 FCFA (56 %)_

1. ✅ ABENA Paul — payé
2. 🟡 BELLA Marie — 5 000 / 10 000
3. ❌ DJOMO Eric — 0 / 10 000
```

### Reçu de versement (au membre)

Numéroté par année : 2027-0001, 2027-0002… Le texte est figé au moment du versement et conservé. Une annulation produit un message d’annulation qui cite le numéro du reçu.

```
*APSBEC — Reçu n° 2027-0042*
Membre : ABENA Paul
Date : 05/03/2027 · Espèces
Montant reçu : *10 000 FCFA*

Réparti sur :
• Inscription 2027 : 5 000
• Janvier 2027 : 2 000
• Février 2027 : 2 000
• Mars 2027 : 1 000 (reste 1 000 avant le 10/03)

Situation : ✅ à jour
Trésorier : <nom du trésorier>
Merci pour votre engagement !
```

### Mesures (partage volontaire par le membre)

Le membre ouvre WhatsApp avec le texte pré-rempli (`https://wa.me/?text=`) et choisit le destinataire. Le bureau n’a aucun accès à ces données dans l’outil.

```
*APSBEC — Mes mesures (poids)*
18/12/2026 : 72,0 kg
10/12/2026 : 72,5 kg
01/12/2026 : 73,0 kg
_Évolution : −1,0 kg_
```

## Modèle de données

Une seule table `Membre` porte à la fois les membres et les comptes du bureau : un trésorier est aussi un membre qui cotise. Un compte Coach (ou un compte technique) qui ne cotise pas a `cotisant = false`. Les montants sont des entiers en FCFA. Les mois sont des dates au 1er du mois. La table `Imputation` est un cache : elle est effacée puis recalculée pour un membre à chaque changement.

```prisma
enum Role { ADMIN TRESORIER PRESIDENT BUREAU COACH MEMBRE }
enum StatutMembre { EN_ATTENTE ACTIF SUSPENDU DEMISSIONNAIRE REFUSE }
enum TarifType { INSCRIPTION MENSUALITE }
enum ModePaiement { ESPECES MOBILE_MONEY }
enum VersementType { COTISATION EXCEPTIONNELLE }
enum EcheanceType { OUVERTURE INSCRIPTION MENSUALITE }
enum ExceptionnelleType { FIXE_TOUS FIXE_CHOISIS LIBRE }
enum DepenseStatut { A_VALIDER VALIDEE REJETEE }
enum TypeMesure { POIDS TAILLE TOUR_TAILLE }

model Reglages {
  id                 Int     @id @default(1)
  nomAssociation     String  @default("APSBEC")
  jourLimite         Int     @default(10)
  seuilRetardMois    Int     @default(2)
  telephoneTresorier String?
  soldeInitialCaisse Int     @default(0)
  updatedAt          DateTime @updatedAt
}

model Tarif {
  id          String    @id @default(cuid())
  type        TarifType
  montant     Int
  dateEffet   DateTime  @db.Date // 1er du mois
  createdById String
  createdAt   DateTime  @default(now())
  @@unique([type, dateEffet])
}

model Membre {
  id              String       @id @default(cuid())
  nom             String
  prenom          String
  telephone       String       @unique // E.164 : +2376XXXXXXXX
  dateNaissance   DateTime     @db.Date
  pinHash         String
  roles           Role[]       @default([MEMBRE])
  cotisant        Boolean      @default(true)
  statut          StatutMembre @default(EN_ATTENTE)
  dateDemande     DateTime     @default(now())
  moisAdhesion    DateTime?    @db.Date
  moisDemission   DateTime?    @db.Date
  soldeOuverture  Int          @default(0) // + dette, - avance
  motifRefus      String?
  valideParId     String?
  valideLe        DateTime?
  echecsConnexion Int          @default(0)
  bloqueJusqua    DateTime?
  createdAt       DateTime     @default(now())
  suspensions     Suspension[]
  versements      Versement[]  @relation("VersementsMembre")
  imputations     Imputation[]
  participations  ParticipationExceptionnelle[]
  sessions        Session[]
  mesures         Mesure[]
}

model Mesure {
  id        String     @id @default(cuid())
  membreId  String
  membre    Membre     @relation(fields: [membreId], references: [id])
  type      TypeMesure
  valeur    Int // POIDS : décigrammes (720 = 72,0 kg) ; TAILLE / TOUR_TAILLE : cm
  datePrise DateTime   @db.Date
  note      String?
  creeLe    DateTime   @default(now())
  @@index([membreId, type, datePrise])
}

model Suspension {
  id          String    @id @default(cuid())
  membreId    String
  membre      Membre    @relation(fields: [membreId], references: [id])
  moisDebut   DateTime  @db.Date
  moisFin     DateTime? @db.Date // null = en cours
  motif       String
  createdById String
  createdAt   DateTime  @default(now())
}

model Versement {
  id               String        @id @default(cuid())
  membreId         String
  membre           Membre        @relation("VersementsMembre", fields: [membreId], references: [id])
  type             VersementType
  exceptionnelleId String?
  exceptionnelle   CotisationExceptionnelle? @relation(fields: [exceptionnelleId], references: [id])
  montant          Int
  mode             ModePaiement
  reference        String? // obligatoire si MOBILE_MONEY
  date             DateTime      @db.Date
  numeroRecu       String        @unique // 2027-0042
  texteRecu        String        @db.Text
  annule           Boolean       @default(false)
  motifAnnulation  String?
  annuleLe         DateTime?
  annuleParId      String?
  saisiParId       String
  createdAt        DateTime      @default(now())
  imputations      Imputation[]
  @@index([membreId, date])
}

model Imputation {
  id          String       @id @default(cuid())
  versementId String
  versement   Versement    @relation(fields: [versementId], references: [id])
  membreId    String
  membre      Membre       @relation(fields: [membreId], references: [id])
  echeance    EcheanceType
  annee       Int?
  mois        Int? // 1 à 12
  montant     Int
  @@index([membreId])
}

model CompteurRecu {
  annee   Int @id
  dernier Int @default(0)
}

model CotisationExceptionnelle {
  id           String             @id @default(cuid())
  titre        String
  type         ExceptionnelleType
  montant      Int? // null si LIBRE
  dateLimite   DateTime?          @db.Date
  objectif     Int? // collecte libre
  cloturee     Boolean            @default(false)
  createdById  String
  createdAt    DateTime           @default(now())
  participants ParticipationExceptionnelle[]
  versements   Versement[]
}

model ParticipationExceptionnelle {
  cotisationId String
  cotisation   CotisationExceptionnelle @relation(fields: [cotisationId], references: [id])
  membreId     String
  membre       Membre @relation(fields: [membreId], references: [id])
  @@id([cotisationId, membreId])
}

model CategorieDepense {
  id       String    @id @default(cuid())
  nom      String    @unique
  actif    Boolean   @default(true)
  depenses Depense[]
}

model Depense {
  id             String           @id @default(cuid())
  montant        Int
  categorieId    String
  categorie      CategorieDepense @relation(fields: [categorieId], references: [id])
  motif          String
  date           DateTime         @db.Date
  justificatif   String? // chemin du fichier image
  statut         DepenseStatut    @default(A_VALIDER)
  saisieParId    String
  valideeParId   String?
  valideeLe      DateTime?
  motifRejet     String?
  createdAt      DateTime         @default(now())
}

model Session {
  id        String   @id // jeton aléatoire hashé
  membreId  String
  membre    Membre   @relation(fields: [membreId], references: [id])
  expiresAt DateTime
  createdAt DateTime @default(now())
}

model JournalAudit {
  id        String   @id @default(cuid())
  acteurId  String
  action    String // ex. VERSEMENT_ANNULE
  entite    String
  entiteId  String
  details   Json?
  createdAt DateTime @default(now())
  @@index([entite, entiteId])
}
```

Pour une cotisation de type FIXE\_TOUS, les participants sont figés à la création : tous les membres actifs ce jour-là. Le solde de caisse vaut le solde initial, plus les versements non annulés, moins les dépenses validées.

## Architecture, sécurité et déploiement

Une seule application Next.js rendue côté serveur, une base PostgreSQL, un volume pour les photos de justificatifs. Le tout tourne sur le serveur Coolify, derrière HTTPS.

### Pile technique

| Couche | Choix |
| --- | --- |
| Application | Next.js 15 (App Router), TypeScript strict, Server Components et Server Actions |
| Interface | Tailwind CSS, shadcn/ui (seulement les composants utilisés), lucide-react |
| Formulaires | react-hook-form + zod (mêmes schémas côté client et serveur) |
| Base de données | PostgreSQL 16 + Prisma |
| Dates | date-fns + date-fns-tz, fuseau `Africa/Douala`, format JJ/MM/AAAA |
| PIN | @node-rs/argon2 (argon2id) |
| Images | Compression dans le navigateur (1 600 px, JPEG qualité 0,7), puis sharp côté serveur |
| Tests | Vitest pour le moteur de calcul, Playwright pour 3 parcours en vue mobile |
| Déploiement | Dockerfile multi-étapes, sortie `standalone`, Coolify |

### Organisation du code

```
src/
  app/
    (public)/inscription, connexion
    (membre)/ma-situation, mes-recus, exceptionnelles
    (bureau)/accueil, membres, membres/[id], encaisser, caisse,
             depenses, exceptionnelles, listes, reglages
    api/justificatifs/[id]/route.ts   // image servie après contrôle du rôle
  lib/
    ledger/        // moteur pur : échéances, imputation, état (aucun accès base)
    whatsapp/      // générateurs de texte : liste, liste exceptionnelle, reçu
    auth/          // sessions, PIN, requireRole()
    db.ts, money.ts, dates.ts, phone.ts
  components/      // barre d'onglets, carte membre, pavé montant, pastille
prisma/schema.prisma, seed.ts
```

Le dossier `lib/ledger` est le cœur métier. Il reçoit en entrée le membre, ses suspensions, ses versements, les tarifs, les réglages et une date T. Il rend les échéances, les imputations et l’état. Il ne touche jamais la base, ce qui le rend facile à tester.

### Sécurité

- Session dans un cookie `httpOnly`, `secure`, `SameSite=Lax`, durée 30 jours pour un membre, 12 heures pour le bureau. Le jeton est stocké haché en base.
- PIN haché en argon2id. Blocage du compte 15 minutes après 5 échecs.
- Chaque Server Action vérifie le rôle côté serveur avec `requireRole()`. Masquer un bouton ne suffit pas.
- Un membre ne lit que ses propres données : toute requête de l’espace membre filtre sur l’identifiant de la session.
- Les justificatifs sont hors du dossier public, servis par une route qui contrôle le rôle.
- Journal d’audit pour : validation et refus d’inscription, versement, annulation, suspension, démission, solde d’ouverture, changement de tarif ou de réglage, dépense validée ou rejetée, PIN réinitialisé.
- Le formulaire d’inscription publique est limité à 5 envois par heure et par adresse IP, avec un champ piège invisible contre les robots.
- Les numéros sont normalisés au format +237 et 9 chiffres avant tout enregistrement ou recherche.

### Déploiement sur Coolify

1. Créer le dépôt Git privé `apsbec-gestion`.
2. Dans Coolify, créer un service PostgreSQL 16 et noter son URL interne.
3. Créer l’application depuis le dépôt, en build Dockerfile.
4. Variables : `DATABASE_URL`, `APP_URL=https://apsbec.org`, `UPLOAD_DIR=/data/uploads`, `SEED_ADMIN_PHONE`, `SEED_ADMIN_PIN`, `TZ=Africa/Douala`.
5. Volume persistant monté sur `/data/uploads`.
6. Commande de démarrage : `prisma migrate deploy` puis `node server.js`.
7. DNS : un enregistrement A `apsbec.org` vers l’IP du serveur Coolify. Le certificat HTTPS est géré par Coolify.
8. Sauvegarde quotidienne de PostgreSQL dans Coolify, avec une copie hors du serveur, et sauvegarde hebdomadaire du volume des justificatifs.
9. Premier lancement : `prisma db seed` crée le compte admin, les tarifs par défaut au 1er janvier 2027 et les catégories de dépenses.

## Prompts Cursor

Quinze prompts à donner à Cursor dans l’ordre, un par session de l’agent. Chaque prompt se termine par une vérification. Ne passe au suivant que lorsqu’elle est verte.

**Avant de commencer :** exporte ce document en Markdown et enregistre-le dans le dépôt sous `docs/cahier-des-charges.md`. Les prompts y renvoient. Copie aussi le logo SVG dans `public/logo.svg`.

### P0 — Règles permanentes du projet

Crée le fichier `.cursor/rules/apsbec.mdc` avec ce contenu. Cursor l’applique à chaque prompt.

```markdown
---
description: Règles du projet APSBEC Gestion
alwaysApply: true
---
- Projet : outil de gestion de l'association sportive APSBEC. Spécification complète : docs/cahier-des-charges.md. Relis la section concernée avant chaque tâche.
- Interface 100 % en français. Montants en FCFA entiers, affichés "10 000 FCFA" (espace insécable). Dates JJ/MM/AAAA, fuseau Africa/Douala.
- Mobile d'abord : chaque écran est conçu à 360 px de large, puis élargi. Cibles tactiles d'au moins 48 px. Navigation par barre d'onglets en bas. Montants saisis avec inputmode="numeric".
- Stack : Next.js 15 App Router, TypeScript strict, Tailwind, shadcn/ui, Prisma, PostgreSQL, zod, react-hook-form, date-fns. Aucune autre dépendance sans me demander.
- Server Components par défaut. "use client" seulement pour l'interactivité.
- Toute mutation est une Server Action qui : 1) valide l'entrée avec zod, 2) appelle requireRole(), 3) écrit dans une transaction Prisma, 4) écrit le JournalAudit si le cahier des charges le prévoit, 5) appelle recalculerMembre(membreId) si cela touche ses cotisations.
- Le moteur src/lib/ledger est pur : aucun import de Prisma ni de Next, aucun appel à new Date() sans argument. La date de référence est toujours un paramètre.
- On ne supprime jamais un versement ni une dépense : on annule ou on rejette avec un motif.
- Couleurs : vert #279F14 (primaire), rouge #ED1212, jaune #F9D500, vert foncé #005523, texte #231111.
- À la fin de chaque tâche, npm run lint, npm run typecheck et npm test doivent passer.
```

### P1 — Socle du projet et coque mobile

```
Initialise le projet "apsbec-gestion" dans le dossier courant (Next.js 15, App Router, TypeScript, Tailwind, ESLint, dossier src, alias @/*).
Le dossier contient déjà .cursor/, docs/, prompts/, public/logo.svg et README.md : create-next-app refuse un dossier non vide, donc génère l'application dans un dossier temporaire puis déplace ses fichiers ici, sans écraser ces éléments.

1. Ajoute shadcn/ui et seulement ces composants : button, input, label, card, badge, dialog, drawer, select, form, sonner, tabs, table, skeleton, separator.
2. Définis les couleurs APSBEC en variables CSS (primary = #279F14, destructive = #ED1212, warning = #F9D500, accent = #005523, foreground = #231111). Police Inter via next/font.
3. next.config : output "standalone".
4. Scripts package.json : typecheck (tsc --noEmit), test (vitest run), db:migrate, db:seed. Installe vitest.
5. Crée la coque mobile dans src/components/app-shell : un en-tête compact (logo 32 px + titre de la page) et un composant BottomNav qui reçoit une liste d'onglets (icône lucide, libellé, href) et met en évidence l'onglet actif. Le contenu a une marge basse pour ne pas passer sous la barre, et la barre respecte env(safe-area-inset-bottom).
6. Ajoute public/manifest.webmanifest (name "APSBEC Gestion", short_name "APSBEC", theme_color #279F14, background_color #FFFFFF, display standalone, start_url /). Génère des icônes PNG 192 et 512 à partir de public/logo.svg avec un script node utilisant sharp (scripts/icons.mjs). Ajoute les balises meta pour l'installation sur iPhone et Android.
7. Écris un Dockerfile multi-étapes (deps, build, runner en node:20-alpine, utilisateur non root). Le runner copie .next/standalone, .next/static, public et prisma, installe la CLI prisma, et démarre avec "npx prisma migrate deploy && node server.js". Ajoute .dockerignore et .env.example (DATABASE_URL, APP_URL, UPLOAD_DIR, SEED_ADMIN_PHONE, SEED_ADMIN_PIN, TZ).
8. Page d'accueil provisoire qui affiche la coque avec 4 onglets factices.

Vérification : npm run build passe ; l'outil de développement du navigateur en vue iPhone SE (375 px) montre l'en-tête, le contenu et la barre d'onglets sans débordement horizontal.
```

### P2 — Base de données, seed et utilitaires

```
Lis la section "Modèle de données" de docs/cahier-des-charges.md.

1. Installe prisma et @prisma/client. Copie le schéma tel quel dans prisma/schema.prisma (provider postgresql). Crée la migration initiale "init".
2. src/lib/db.ts : PrismaClient en singleton (pas de nouvelle instance au rechargement en développement).
3. prisma/seed.ts, idempotent (upsert) : Reglages id=1 ; tarifs INSCRIPTION 5000 et MENSUALITE 2000 avec dateEffet 2027-01-01 ; catégories de dépenses (Matériel sportif, Location terrain, Transport, Rafraîchissements, Communication, Événement, Divers) ; compte admin depuis SEED_ADMIN_PHONE et SEED_ADMIN_PIN avec roles [ADMIN, TRESORIER, MEMBRE], statut ACTIF, moisAdhesion 2027-01-01. Le PIN est haché avec @node-rs/argon2.
4. src/lib/phone.ts : normalizePhone(input) renvoie "+237" suivi de 9 chiffres. Accepte "6XX XX XX XX", "2376XXXXXXXX", "+237 6XX...", "00237..." ; lève une erreur sinon. formatPhone() pour l'affichage "+237 6XX XX XX XX".
5. src/lib/money.ts : formatFCFA(n) → "10 000 FCFA" (espace insécable), parseMontant(texte) qui refuse les décimales et les valeurs négatives.
6. src/lib/dates.ts, fuseau Africa/Douala : todayDouala(), firstOfMonth(d), addMonths(d, n), monthKey(d) → "2027-03", moisLabel(d) → "Mars 2027", formatDate(d) → "05/03/2027".

Vérification : tests Vitest pour phone, money et dates (au moins 6 cas pour phone) ; npx prisma migrate dev et npx prisma db seed passent sur une base locale.
```

### P3 — Moteur de calcul (le prompt le plus important)

```
Lis entièrement la section "Règles de gestion" de docs/cahier-des-charges.md, y compris le tableau des exemples chiffrés.

Crée le module pur src/lib/ledger (aucun import de Prisma, Next ou d'horloge).

Types d'entrée :
- MembreLedger { dateDemande: Date; moisAdhesion: Date; moisDemission: Date | null; soldeOuverture: number; estNouveau: boolean }
- SuspensionLedger { moisDebut: Date; moisFin: Date | null }  // moisFin null = sans fin
- VersementLedger { id: string; date: Date; createdAt: Date; montant: number }  // cotisations non annulées uniquement
- TarifLedger { type: "INSCRIPTION" | "MENSUALITE"; montant: number; dateEffet: Date }
- ReglagesLedger { jourLimite: number; seuilRetardMois: number }

Fonctions exportées :
1. tarifEnVigueur(tarifs, type, mois) : le tarif dont la dateEffet est la plus récente et <= au 1er du mois.
2. moisActifs(membre, suspensions, annee) : les mois de l'année où le membre doit une mensualité (à partir du moisAdhesion inclus, avant ou égal à moisDemission, hors suspensions).
3. genererEcheances(membre, suspensions, tarifs, jusquA) : liste ordonnée d'échéances { cle, type: OUVERTURE|INSCRIPTION|MENSUALITE, annee, mois, montant, dateEchue }.
   - OUVERTURE si soldeOuverture > 0, en premier, dateEchue = moisAdhesion.
   - INSCRIPTION de l'année Y si moisActifs(Y) n'est pas vide ; montant = tarif au 1er janvier de Y, ou au moisAdhesion si l'adhésion est dans l'année Y.
   - MENSUALITE pour chaque mois actif ; montant = tarif au 1er du mois.
   - dateEchue d'un mois M : le lendemain du jour limite de M (jourLimite = 10 → le 11 à 00:00). dateEchue de l'inscription Y : celle du premier mois actif de Y. Pour un nouveau membre (estNouveau), l'inscription et le mois d'adhésion sont échus à dateDemande + jourLimite jours.
   - Ordre chronologique ; dans une même année, l'INSCRIPTION de Y est avant la MENSUALITE de janvier Y.
4. imputer(input) : rejoue les versements triés par (date, createdAt). Un soldeOuverture négatif devient un versement virtuel d'id "ouverture", daté du moisAdhesion, placé en premier. Pour chaque versement daté V, dans l'année Y, répartis le montant dans cet ordre jusqu'à épuisement :
   a. l'INSCRIPTION de Y si elle existe et a un reste ;
   b. toutes les échéances restantes dont le mois est <= au mois de V, de la plus ancienne à la plus récente (OUVERTURE d'abord) ;
   c. les échéances futures dans l'ordre chronologique (l'inscription Y+1 avant janvier Y+1). Génère les échéances futures au fur et à mesure, sans limite artificielle, mais arrête-toi si le membre a démissionné ou si une suspension sans fin couvre tout le futur ; dans ce cas le reste est rendu dans un champ "nonImpute".
   Rend { imputations: {versementId, cleEcheance, type, annee, mois, montant}[], echeances avec leur reste, nonImpute }.
5. etat(input & { dateRef }) : { montantDu, retardMois, avanceMois, avancePartielle, inscriptionAnneePayee, pastille: "A_JOUR" | "ALERTE" | "RETARD", grille } où
   - montantDu = somme des restes des échéances dont dateEchue <= dateRef ;
   - retardMois = ceil(montantDu hors inscriptions / mensualité en vigueur à dateRef) ;
   - pastille = A_JOUR si montantDu = 0, RETARD si retardMois >= seuilRetardMois, ALERTE sinon ;
   - grille = les 12 mois de l'année de dateRef avec un statut PAYE | PARTIEL | DU | EN_RETARD | SUSPENDU | FUTUR | HORS_ADHESION et le montant payé.
6. simulerVersement(input, nouveauVersement) : la répartition qu'aurait ce versement, pour l'aperçu avant validation.

Tests Vitest obligatoires dans src/lib/ledger/ledger.test.ts (tarifs 5000/2000, jour limite 10, sauf mention) :
- Les cas A, B, C, D, E et F du tableau des exemples, avec exactement les répartitions et états indiqués.
- Versement de 1 500 : mois partiellement payé (statut PARTIEL, reste 500).
- Bascule du jour limite : au 10 mars, mars n'est pas en retard ; au 11 mars, il l'est.
- Changement de tarif : mensualité 2 500 à partir du 2027-07-01 ; juin vaut 2 000, juillet 2 500.
- Suspension de mars à mai pendant une avance : la répartition saute mars, avril et mai.
- Démission en mai : aucune échéance après mai, la dette antérieure reste, l'excédent va dans nonImpute.
- Annulation : retirer un versement et rejouer donne la même chose que s'il n'avait jamais existé.
- Solde d'ouverture négatif de -4 000 au 1er janvier 2027 : le crédit va d'abord à l'inscription 2027 (4 000 payés sur 5 000), aucun mois n'est couvert.

Vérification : npm test, tous les tests verts. Ne passe à la suite que s'ils le sont.
```

### P4 — Inscription publique, connexion et sessions

```
Lis les sections "Rôles et droits d'accès", "Parcours et écrans" (E1, E2) et "Sécurité".

1. src/lib/auth : création de session (jeton de 32 octets aléatoires, stocké haché en SHA-256 dans Session), cookie "apsbec_session" httpOnly, secure, SameSite=Lax ; durée 30 jours si le compte n'a que le rôle MEMBRE, 12 heures sinon. getSession(), requireSession(), requireRole(...roles), logout().
2. PIN : hachage argon2id. PIN de 4 à 6 chiffres pour un membre ; 6 chiffres exigés si le compte a ADMIN, TRESORIER ou PRESIDENT. Après 5 échecs, bloqueJusqua = maintenant + 15 min.
3. E1 /inscription (public, mobile) : logo, nom, prénom, numéro WhatsApp, date de naissance (3 listes jour/mois/année plutôt qu'un calendrier), PIN et confirmation (inputmode numeric, masqués), case "J'accepte que mes informations servent à la gestion de l'APSBEC". Champ piège invisible "site". Limite de 5 envois par heure et par IP (compteur en mémoire, suffisant pour une instance). Numéro déjà connu : message "Ce numéro est déjà inscrit, contactez le trésorier". Crée le membre en EN_ATTENTE. Écran de fin : "Demande envoyée. Le trésorier va la valider."
4. E2 /connexion : numéro + PIN ; un compte EN_ATTENTE voit "Votre inscription n'est pas encore validée" ; REFUSE et DEMISSIONNAIRE ne peuvent pas se connecter. Redirection après connexion : /accueil si le compte a un rôle du bureau, /membres s'il a Coach sans rôle de bureau, sinon /ma-situation.
5. middleware.ts : protège tout sauf /inscription, /connexion, les fichiers statiques et le manifest.
6. BottomNav alimentée selon les rôles (tableau "Onglets par rôle"). Un compte avec plusieurs rôles reçoit l'union, limitée à 5 onglets, dans cet ordre : Accueil, Membres, Encaisser, Caisse, Listes, Dépenses à valider, Réglages ; les onglets en trop vont dans un menu "Plus".

Vérification : inscription puis connexion refusée (en attente) ; connexion de l'admin du seed ; 5 PIN faux bloquent le compte ; un compte MEMBRE qui ouvre /reglages reçoit une page 403.
```

### P5 — Validation des inscriptions, liste et fiche membre

```
Lis "Parcours et écrans" (E3 à E6) et "Règles de gestion".

1. src/server/ledger-service.ts : chargerEntreeLedger(membreId) et chargerTousLesEtats(dateRef). Ce dernier charge en 4 requêtes au plus (membres actifs et suspendus, suspensions, versements de cotisation non annulés, tarifs + réglages) et appelle etat() pour chaque membre. Pas de requête par membre.
2. recalculerMembre(membreId, tx) : appelle imputer() et remplace les lignes Imputation du membre (deleteMany puis createMany) dans la transaction donnée.
3. E4 Demandes en attente : cartes avec nom, numéro (lien wa.me), date de demande. Valider ouvre un tiroir (drawer) avec le mois d'adhésion prérempli (mois de la demande, modifiable) et une case "Ancien membre (reprise)" qui met le mois d'adhésion à janvier 2027 et propose la saisie du solde d'ouverture. Refuser exige un motif. Audit dans les deux cas.
4. E5 Membres : recherche instantanée (nom, prénom, numéro) dès 2 caractères, filtres en puces (Tous, ✅, ⚠️, ❌, Suspendus, Démissionnaires). Ligne : pastille, NOM Prénom, montant dû. Tri alphabétique.
5. E6 Fiche membre : en-tête (nom, numéro avec boutons Appeler et WhatsApp, statut, pastille), bloc chiffres (montant dû, retard ou avance, inscription de l'année), grille des 12 mois en 4 colonnes x 3 lignes (couleur par statut, montant payé sous le mois), historique des versements (les annulés barrés avec leur motif). Bouton principal "Encaisser" vers /encaisser?membre=<id>. Les autres actions sont dans un menu.
6. E3 Accueil bureau : cartes de compteurs (actifs, ✅, ⚠️, ❌, demandes en attente, dépenses à valider) qui mènent aux listes filtrées ; solde de caisse et encaissé du mois (visibles plus tard, après P9 ; affiche un emplacement en attendant).

Vérification : valider deux demandes, voir les fiches et la grille ; chargerTousLesEtats avec 200 membres de test générés répond en moins de 300 ms.
```

### P6 — Encaisser, reçu et annulation

```
Lis E7, E8, E9 et la section "Formats WhatsApp" (reçu).

1. src/lib/whatsapp/recu.ts : texteRecu({ numero, membre, date, mode, reference, montant, imputations, etatApres, tresorier, jourLimite }) qui produit exactement le format du cahier des charges (libellés "Inscription 2027", "Mars 2027", "Solde d'ouverture", mention "(reste X avant le JJ/MM)" pour un mois partiel). texteAnnulation(versement, motif). lienWhatsApp(telephone, texte) → https://wa.me/237...?text=... Tests Vitest sur le cas A.
2. E7 /encaisser (TRESORIER) : choix du membre (recherche), montant sur pavé numérique avec boutons rapides (2 000, 5 000, 10 000), mode Espèces ou Mobile Money (référence obligatoire si Mobile Money), date (aujourd'hui par défaut, pas dans le futur, pas plus de 60 jours en arrière). À chaque changement du montant, l'aperçu de la répartition s'affiche via simulerVersement.
3. Validation dans une seule transaction : incrémente CompteurRecu de l'année (upsert puis update increment, numéro "2027-0042" sur 4 chiffres), crée le Versement, recalculerMembre, calcule l'état après, génère et enregistre texteRecu, écrit l'audit. Protège contre le double envoi (bouton désactivé + jeton d'idempotence dans le formulaire).
4. E8 après validation : le texte du reçu, boutons "Envoyer sur WhatsApp" (lien wa.me au numéro du membre) et "Copier", puis "Nouvel encaissement".
5. E9 annulation depuis la fiche membre : motif obligatoire (10 caractères au moins), confirmation, transaction (annule = true, recalculerMembre, audit), puis texte d'annulation à envoyer au membre.

Vérification : rejouer le cas A dans l'interface donne le reçu du cahier des charges ; annuler ce versement remet le membre dans son état d'avant ; deux clics rapides ne créent qu'un versement.
```

### P7 — Statuts et solde d’ouverture

```
Lis "Statuts d'un membre" et "Échéances d'un membre".

Depuis le menu de la fiche membre (TRESORIER ou ADMIN), chaque action dans un tiroir, avec confirmation, audit et recalculerMembre :
1. Suspendre : mois de début (par défaut le mois en cours), mois de fin facultatif, motif. Statut SUSPENDU. Refuse un chevauchement avec une suspension existante.
2. Réactiver : ferme la suspension en cours au mois précédent ; statut ACTIF.
3. Démission : mois de démission (par défaut le mois en cours) ; statut DEMISSIONNAIRE ; affiche avant confirmation la dette qui restera due.
4. Solde d'ouverture : montant signé (dette ou avance, choisis par deux boutons plutôt que par un signe moins), modifiable tant qu'aucun versement n'existe pour ce membre, puis verrouillé (l'admin peut déverrouiller avec un motif).
5. Réinitialiser le PIN : génère un PIN provisoire de 6 chiffres affiché une seule fois, avec un bouton pour l'envoyer au membre sur WhatsApp.
6. Modifier l'identité (nom, prénom, numéro, date de naissance), avec contrôle d'unicité du numéro.

Vérification : le cas D (suspension janvier–juin, reprise juillet) donne dans l'interface l'état du cahier des charges.
```

### P8 — Cotisations exceptionnelles

```
Lis E10 et la liste exceptionnelle dans "Formats WhatsApp".

1. /exceptionnelles (TRESORIER, ADMIN) : liste des cotisations (ouvertes puis clôturées) avec titre, type, collecté / attendu et barre de progression.
2. Création : titre, type FIXE_TOUS | FIXE_CHOISIS | LIBRE, montant (obligatoire sauf LIBRE), objectif facultatif (LIBRE), date limite facultative. FIXE_TOUS fige comme participants tous les membres ACTIFS du jour. FIXE_CHOISIS ouvre une liste de membres à cocher, avec recherche et "Tout cocher".
3. Détail : participants avec leur statut (payé, partiel, rien) et le montant versé ; ajout ou retrait d'un participant (retrait interdit s'il a déjà versé).
4. Encaissement ciblé depuis le détail ou depuis /encaisser (sélecteur "Pour : Cotisation | <titre de l'exceptionnelle>"). Type EXCEPTIONNELLE, reçu numéroté dans la même suite, texte de reçu adapté ("Pour : Tenue officielle 2027 — payé 5 000 / 10 000"). Pour un montant fixe, refuse un versement qui dépasse le reste dû. Ces versements n'entrent jamais dans imputer().
5. Clôturer une cotisation : plus d'encaissement possible, elle reste consultable.

Vérification : une tenue à 10 000 pour 3 membres choisis, un versement de 5 000 ; la fiche de cotisation du membre ne change pas.
```

### P9 — Dépenses, justificatifs et caisse

```
Lis E11, E12, E13 et la section "Sécurité" (justificatifs).

1. E12 Nouvelle dépense (TRESORIER) : montant, catégorie, motif, date, photo du justificatif via <input type="file" accept="image/*" capture="environment">. Compresse l'image dans le navigateur (canvas, 1 600 px de côté maximum, JPEG qualité 0,7) avant l'envoi. Côté serveur : vérifie le type réel, repasse l'image dans sharp (suppression des métadonnées EXIF), enregistre sous UPLOAD_DIR/justificatifs/<annee>/<id>.jpg. Statut A_VALIDER.
2. /api/justificatifs/[id] : sert l'image seulement aux rôles du bureau.
3. E13 Dépenses à valider (PRESIDENT) : cartes avec montant, catégorie, motif, auteur, photo en miniature qui s'agrandit au toucher. Valider ou Rejeter (motif obligatoire). Celui qui a saisi la dépense ne peut pas la valider. Audit.
4. E11 Caisse (TRESORIER, PRESIDENT, ADMIN, BUREAU en lecture) : solde = soldeInitialCaisse + versements non annulés (cotisations et exceptionnelles) − dépenses VALIDEE. Entrées et sorties du mois choisi (sélecteur de mois), répartition des sorties par catégorie, liste des dépenses avec leur statut. Signale à part le montant des dépenses en attente.
5. Branche le solde et l'encaissé du mois sur l'accueil bureau (E3).

Vérification : une photo de 4 Mo prise au téléphone arrive sur le serveur sous 400 Ko ; une dépense rejetée ne change pas le solde.
```

### P10 — Listes WhatsApp

```
Lis "Formats WhatsApp" (les deux listes).

1. src/lib/whatsapp/liste.ts : texteListeCotisations(etats, reglages, tarifs, dateRef) et texteListeExceptionnelle(cotisation, participants, versements, dateRef), au format exact du cahier des charges : membres ACTIFS seulement, ordre alphabétique NOM puis Prénom (comparaison "fr" insensible aux accents), numérotation, ligne de synthèse, pied de page avec le numéro du trésorier et l'adresse du site. Wording : "à jour", "doit X", "retard N mois", "avance N mois", "à jour des mois" quand seule l'inscription est due. Tests Vitest sur 4 membres types.
2. E14 /listes (rôles du bureau) : deux onglets "Cotisations" et "Exceptionnelles" (choix de la cotisation). Date de référence = aujourd'hui, modifiable. Aperçu du texte dans un bloc défilant, nombre de caractères, bouton "Copier" (navigator.clipboard avec repli pour les vieux navigateurs) et bouton "Ouvrir WhatsApp" (https://wa.me/?text=...). Si le texte dépasse 4 000 caractères, propose aussi un découpage en plusieurs messages numérotés (1/3, 2/3…) sans couper une ligne de membre.

Vérification : avec 200 membres de test, la liste se génère en moins de 500 ms et se colle correctement dans WhatsApp (gras et italique rendus).
```

### P11 — Espace membre

```
Lis E16, E17 et la règle de sécurité sur l'espace membre.

1. /ma-situation : grande pastille avec son libellé, montant dû, retard ou avance, inscription de l'année payée ou non, grille des 12 mois (même composant que la fiche bureau), bouton principal "Payer : contacter le trésorier" (wa.me vers Reglages.telephoneTresorier avec un message prérempli "Bonjour, je souhaite régler mes cotisations. NOM Prénom").
2. /mes-recus : liste de ses versements, du plus récent au plus ancien ; un toucher ouvre le texte du reçu, avec bouton Copier.
3. /exceptionnelles côté membre : les cotisations où il est participant, avec ce qu'il a versé et ce qu'il reste.
4. Changer son PIN (ancien PIN + nouveau deux fois).
5. Toutes les requêtes de ces pages filtrent sur session.membreId ; aucun identifiant de membre ne passe dans l'URL.

Vérification : un membre ne peut pas voir les données d'un autre même en modifiant une requête.
```

### P12 — Réglages, comptes du bureau et journal

```
Lis E15 et le tableau des paramètres dans "Règles de gestion".

1. /reglages (ADMIN) en sections : Tarifs (historique des tarifs ; ajout d'un tarif avec date d'effet obligatoirement au 1er d'un mois futur ; aperçu "Ce changement s'appliquera aux mensualités à partir de <mois>"), Paiement (jour limite 1–28, seuil ❌ 1–12, numéro du trésorier), Caisse (solde initial, modifiable avec motif), Lien d'inscription (URL complète, boutons Copier et Partager sur WhatsApp avec un message d'invitation), Catégories de dépenses.
2. Comptes du bureau : liste des membres qui ont un rôle autre que MEMBRE ; attribuer ou retirer un rôle à un membre existant (recherche), y compris Coach. Attribuer Coach met `cotisant = false` ; le retirer remet `cotisant = true` et recalcule le membre. Interdit de retirer le dernier ADMIN. Un compte qui reçoit ADMIN, TRESORIER ou PRESIDENT avec un PIN de moins de 6 chiffres devra le changer à sa prochaine connexion.
3. Journal d'audit (ADMIN, PRESIDENT) : liste filtrable par type d'action et par membre, du plus récent au plus ancien, 50 par page.
4. Après chaque changement de tarif, de jour limite ou de seuil : recalcule les imputations de tous les membres dans une tâche (boucle par lots de 20) et affiche le temps pris.

Vérification : passer la mensualité à 2 500 au 1er du mois prochain ne change aucun montant déjà passé.
```

### P13 — Finitions mobile, performance et tests de bout en bout

```
1. Passe chaque écran en revue à 360 px et 768 px : aucun défilement horizontal, cibles d'au moins 48 px, champs non masqués par le clavier, états vides ("Aucune demande en attente"), états de chargement (skeleton), messages d'erreur en français clair.
2. Contraste AA sur toutes les pastilles et boutons (le jaune #F9D500 se met sur texte foncé, jamais sur texte blanc).
3. Performance : chaque page sous 150 Ko de JavaScript transféré (vérifie avec le rapport de build) ; icônes importées une par une ; pas de librairie de graphiques.
4. Service worker minimal : met en cache la coque et une page "Vous êtes hors ligne". Ne met jamais en cache les données des membres.
5. Playwright en vue mobile (iPhone 12) : (a) inscription publique → validation par le trésorier → connexion du membre ; (b) encaissement du cas A → reçu attendu ; (c) dépense saisie → validée par le président → solde mis à jour.

Vérification : npm run lint, typecheck, test et les 3 tests Playwright passent.
```

### P14 — Déploiement sur Coolify

```
Lis "Déploiement sur Coolify".

1. Vérifie le Dockerfile : build reproductible, image finale sous 250 Mo, utilisateur non root, HEALTHCHECK sur /api/health (nouvelle route qui fait un SELECT 1).
2. Le seed ne s'exécute pas au démarrage : ajoute un script npm "seed:prod" documenté dans le README.
3. Rédige README.md : variables d'environnement, étapes Coolify (service PostgreSQL 16, application Dockerfile, volume /data/uploads, domaine apsbec.org, enregistrement DNS A), premier lancement (seed), sauvegardes (PostgreSQL quotidien dans Coolify, volume hebdomadaire), procédure de restauration testée une fois, mise à jour (push sur main → redéploiement).
4. Ajoute un script scripts/import-membres.ts qui lit un CSV (nom;prenom;telephone;date_naissance;solde_ouverture) et crée les anciens membres en ACTIF, moisAdhesion 2027-01-01, avec un PIN provisoire aléatoire listé dans un fichier de sortie à transmettre aux membres, puis recalcule leurs imputations.

Vérification : docker build puis docker run en local avec une base PostgreSQL répond sur /api/health.
```

## Recette avant mise en service

Ces contrôles se font sur un vrai téléphone Android d’entrée de gamme, en 3G, avec des données de test. L’outil n’est ouvert au groupe WhatsApp qu’une fois tous cochés.

- [ ] Un inconnu s’inscrit par le lien, le trésorier valide, le membre se connecte et voit sa situation.
- [ ] Le même numéro ne peut pas s’inscrire deux fois, même écrit autrement (6XX… et +237 6XX…).
- [ ] Les cas A à F du tableau des exemples donnent dans l’interface les mêmes répartitions et les mêmes états.
- [ ] Le reçu du cas A s’ouvre dans WhatsApp, au bon numéro, avec le texte attendu.
- [ ] Un versement annulé reste visible, barré, et le membre retrouve son état d’avant.
- [ ] Une suspension de janvier à juin, puis une reprise en juillet, donnent le cas D.
- [ ] Un démissionnaire disparaît de la liste WhatsApp, sa dette reste visible sur sa fiche.
- [ ] Un changement de mensualité au mois prochain ne modifie aucun montant passé.
- [ ] Le jour limite réglé à 10 : au 10 du mois le membre est ✅, au 11 il passe ⚠️ s’il n’a pas payé le mois.
- [ ] La liste des cotisations de 200 membres se colle dans le groupe, gras et italique rendus, découpée si elle est trop longue.
- [ ] La liste d’une cotisation exceptionnelle est distincte et ne mélange pas les mensualités.
- [ ] Une dépense avec photo est validée par le président, puis le solde de caisse baisse du bon montant. Le trésorier ne peut pas valider sa propre dépense.
- [ ] Un membre ne voit que ses propres données ; un compte Bureau ne peut ni encaisser ni modifier.
- [ ] Cinq PIN faux bloquent le compte 15 minutes.
- [ ] L’application s’installe sur l’écran d’accueil avec le logo APSBEC.
- [ ] Une sauvegarde PostgreSQL a été restaurée avec succès sur une base de test.
- [ ] Les anciens membres sont importés avec leur solde d’ouverture, et leurs PIN provisoires leur ont été transmis.
