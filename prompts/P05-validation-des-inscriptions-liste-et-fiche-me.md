# P5 — Validation des inscriptions, liste et fiche membre

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis "Parcours et écrans" (E3 à E6) et "Règles de gestion".

1. src/server/ledger-service.ts : chargerEntreeLedger(membreId) et chargerTousLesEtats(dateRef). Ce dernier charge en 4 requêtes au plus (membres actifs et suspendus, suspensions, versements de cotisation non annulés, tarifs + réglages) et appelle etat() pour chaque membre. Pas de requête par membre.
2. recalculerMembre(membreId, tx) : appelle imputer() et remplace les lignes Imputation du membre (deleteMany puis createMany) dans la transaction donnée.
3. E4 Demandes en attente : cartes avec nom, numéro (lien wa.me), date de demande. Valider ouvre un tiroir (drawer) avec le mois d'adhésion prérempli (mois de la demande, modifiable) et une case "Ancien membre (reprise)" qui met le mois d'adhésion à janvier 2027 et propose la saisie du solde d'ouverture. Refuser exige un motif. Audit dans les deux cas.
4. E5 Membres : recherche instantanée (nom, prénom, numéro) dès 2 caractères, filtres en puces (Tous, ✅, ⚠️, ❌, Suspendus, Démissionnaires). Ligne : pastille, NOM Prénom, montant dû. Tri alphabétique.
5. E6 Fiche membre : en-tête (nom, numéro avec boutons Appeler et WhatsApp, statut, pastille), bloc chiffres (montant dû, retard ou avance, inscription de l'année), grille des 12 mois en 4 colonnes x 3 lignes (couleur par statut, montant payé sous le mois), historique des versements (les annulés barrés avec leur motif). Bouton principal "Encaisser" vers /encaisser?membre=<id>. Les autres actions sont dans un menu.
6. E3 Accueil bureau : cartes de compteurs (actifs, ✅, ⚠️, ❌, demandes en attente, dépenses à valider) qui mènent aux listes filtrées ; solde de caisse et encaissé du mois (visibles plus tard, après P9 ; affiche un emplacement en attendant).

Vérification : valider deux demandes, voir les fiches et la grille ; chargerTousLesEtats avec 200 membres de test générés répond en moins de 300 ms.
