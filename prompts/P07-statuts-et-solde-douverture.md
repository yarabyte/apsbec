# P7 — Statuts et solde d’ouverture

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis "Statuts d'un membre" et "Échéances d'un membre".

Depuis le menu de la fiche membre (TRESORIER ou ADMIN), chaque action dans un tiroir, avec confirmation, audit et recalculerMembre :
1. Suspendre : mois de début (par défaut le mois en cours), mois de fin facultatif, motif. Statut SUSPENDU. Refuse un chevauchement avec une suspension existante.
2. Réactiver : ferme la suspension en cours au mois précédent ; statut ACTIF.
3. Démission : mois de démission (par défaut le mois en cours) ; statut DEMISSIONNAIRE ; affiche avant confirmation la dette qui restera due.
4. Solde d'ouverture : montant signé (dette ou avance, choisis par deux boutons plutôt que par un signe moins), modifiable tant qu'aucun versement n'existe pour ce membre, puis verrouillé (l'admin peut déverrouiller avec un motif).
5. Réinitialiser le PIN : génère un PIN provisoire de 6 chiffres affiché une seule fois, avec un bouton pour l'envoyer au membre sur WhatsApp.
6. Modifier l'identité (nom, prénom, numéro, date de naissance), avec contrôle d'unicité du numéro.

Vérification : le cas D (suspension janvier–juin, reprise juillet) donne dans l'interface l'état du cahier des charges.
