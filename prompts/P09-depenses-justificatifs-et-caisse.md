# P9 — Dépenses, justificatifs et caisse

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis E11, E12, E13 et la section "Sécurité" (justificatifs).

1. E12 Nouvelle dépense (TRESORIER) : montant, catégorie, motif, date, photo du justificatif via <input type="file" accept="image/*" capture="environment">. Compresse l'image dans le navigateur (canvas, 1 600 px de côté maximum, JPEG qualité 0,7) avant l'envoi. Côté serveur : vérifie le type réel, repasse l'image dans sharp (suppression des métadonnées EXIF), enregistre sous UPLOAD_DIR/justificatifs/<annee>/<id>.jpg. Statut A_VALIDER.
2. /api/justificatifs/[id] : sert l'image seulement aux rôles du bureau.
3. E13 Dépenses à valider (PRESIDENT) : cartes avec montant, catégorie, motif, auteur, photo en miniature qui s'agrandit au toucher. Valider ou Rejeter (motif obligatoire). Celui qui a saisi la dépense ne peut pas la valider. Audit.
4. E11 Caisse (TRESORIER, PRESIDENT, ADMIN, BUREAU en lecture) : solde = soldeInitialCaisse + versements non annulés (cotisations et exceptionnelles) − dépenses VALIDEE. Entrées et sorties du mois choisi (sélecteur de mois), répartition des sorties par catégorie, liste des dépenses avec leur statut. Signale à part le montant des dépenses en attente.
5. Branche le solde et l'encaissé du mois sur l'accueil bureau (E3).

Vérification : une photo de 4 Mo prise au téléphone arrive sur le serveur sous 400 Ko ; une dépense rejetée ne change pas le solde.
