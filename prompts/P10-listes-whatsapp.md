# P10 — Listes WhatsApp

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis "Formats WhatsApp" (les deux listes).

1. src/lib/whatsapp/liste.ts : texteListeCotisations(etats, reglages, tarifs, dateRef) et texteListeExceptionnelle(cotisation, participants, versements, dateRef), au format exact du cahier des charges : membres ACTIFS seulement, ordre alphabétique NOM puis Prénom (comparaison "fr" insensible aux accents), numérotation, ligne de synthèse, pied de page avec le numéro du trésorier et l'adresse du site. Wording : "à jour", "doit X", "retard N mois", "avance N mois", "à jour des mois" quand seule l'inscription est due. Tests Vitest sur 4 membres types.
2. E14 /listes (rôles du bureau) : deux onglets "Cotisations" et "Exceptionnelles" (choix de la cotisation). Date de référence = aujourd'hui, modifiable. Aperçu du texte dans un bloc défilant, nombre de caractères, bouton "Copier" (navigator.clipboard avec repli pour les vieux navigateurs) et bouton "Ouvrir WhatsApp" (https://wa.me/?text=...). Si le texte dépasse 4 000 caractères, propose aussi un découpage en plusieurs messages numérotés (1/3, 2/3…) sans couper une ligne de membre.

Vérification : avec 200 membres de test, la liste se génère en moins de 500 ms et se colle correctement dans WhatsApp (gras et italique rendus).
