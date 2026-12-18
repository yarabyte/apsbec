# P13 — Finitions mobile, performance et tests de bout en bout

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---
0. Ameliore toutes les interface style  proffessionel Banques
1. Passe chaque écran en revue à 360 px et 768 px : aucun défilement horizontal, cibles d'au moins 48 px, champs non masqués par le clavier, états vides ("Aucune demande en attente"), états de chargement (skeleton), messages d'erreur en français clair.
2. Contraste AA sur toutes les pastilles et boutons (le jaune #F9D500 se met sur texte foncé, jamais sur texte blanc).
3. Performance : chaque page sous 150 Ko de JavaScript transféré (vérifie avec le rapport de build) ; icônes importées une par une ; pas de librairie de graphiques.
4. Service worker minimal : met en cache la coque et une page "Vous êtes hors ligne". Ne met jamais en cache les données des membres.
5. Playwright en vue mobile (iPhone 12) : (a) inscription publique → validation par le trésorier → connexion du membre ; (b) encaissement du cas A → reçu attendu ; (c) dépense saisie → validée par le président → solde mis à jour.

Vérification : npm run lint, typecheck, test et les 3 tests Playwright passent.
