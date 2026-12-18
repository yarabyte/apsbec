# P8 — Cotisations exceptionnelles

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis E10 et la liste exceptionnelle dans "Formats WhatsApp".

1. /exceptionnelles (TRESORIER, ADMIN) : liste des cotisations (ouvertes puis clôturées) avec titre, type, collecté / attendu et barre de progression.
2. Création : titre, type FIXE_TOUS | FIXE_CHOISIS | LIBRE, montant (obligatoire sauf LIBRE), objectif facultatif (LIBRE), date limite facultative. FIXE_TOUS fige comme participants tous les membres ACTIFS du jour. FIXE_CHOISIS ouvre une liste de membres à cocher, avec recherche et "Tout cocher".
3. Détail : participants avec leur statut (payé, partiel, rien) et le montant versé ; ajout ou retrait d'un participant (retrait interdit s'il a déjà versé).
4. Encaissement ciblé depuis le détail ou depuis /encaisser (sélecteur "Pour : Cotisation | <titre de l'exceptionnelle>"). Type EXCEPTIONNELLE, reçu numéroté dans la même suite, texte de reçu adapté ("Pour : Tenue officielle 2027 — payé 5 000 / 10 000"). Pour un montant fixe, refuse un versement qui dépasse le reste dû. Ces versements n'entrent jamais dans imputer().
5. Clôturer une cotisation : plus d'encaissement possible, elle reste consultable.

Vérification : une tenue à 10 000 pour 3 membres choisis, un versement de 5 000 ; la fiche de cotisation du membre ne change pas.
