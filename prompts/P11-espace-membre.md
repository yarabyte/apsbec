# P11 — Espace membre

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis E16, E17 et la règle de sécurité sur l'espace membre.

1. /ma-situation : grande pastille avec son libellé, montant dû, retard ou avance, inscription de l'année payée ou non, grille des 12 mois (même composant que la fiche bureau), bouton principal "Payer : contacter le trésorier" (wa.me vers Reglages.telephoneTresorier avec un message prérempli "Bonjour, je souhaite régler mes cotisations. NOM Prénom").
2. /mes-recus : liste de ses versements, du plus récent au plus ancien ; un toucher ouvre le texte du reçu, avec bouton Copier.
3. /exceptionnelles côté membre : les cotisations où il est participant, avec ce qu'il a versé et ce qu'il reste.
4. Changer son PIN (ancien PIN + nouveau deux fois).
5. Toutes les requêtes de ces pages filtrent sur session.membreId ; aucun identifiant de membre ne passe dans l'URL.

Vérification : un membre ne peut pas voir les données d'un autre même en modifiant une requête.
