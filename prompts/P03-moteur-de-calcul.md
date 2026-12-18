# P3 — Moteur de calcul (le prompt le plus important)

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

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
