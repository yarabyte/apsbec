# P6 — Encaisser, reçu et annulation

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis E7, E8, E9 et la section "Formats WhatsApp" (reçu).

1. src/lib/whatsapp/recu.ts : texteRecu({ numero, membre, date, mode, reference, montant, imputations, etatApres, tresorier, jourLimite }) qui produit exactement le format du cahier des charges (libellés "Inscription 2027", "Mars 2027", "Solde d'ouverture", mention "(reste X avant le JJ/MM)" pour un mois partiel). texteAnnulation(versement, motif). lienWhatsApp(telephone, texte) → https://wa.me/237...?text=... Tests Vitest sur le cas A.
2. E7 /encaisser (TRESORIER) : choix du membre (recherche), montant sur pavé numérique avec boutons rapides (2 000, 5 000, 10 000), mode Espèces ou Mobile Money (référence obligatoire si Mobile Money), date (aujourd'hui par défaut, pas dans le futur, pas plus de 60 jours en arrière). À chaque changement du montant, l'aperçu de la répartition s'affiche via simulerVersement.
3. Validation dans une seule transaction : incrémente CompteurRecu de l'année (upsert puis update increment, numéro "2027-0042" sur 4 chiffres), crée le Versement, recalculerMembre, calcule l'état après, génère et enregistre texteRecu, écrit l'audit. Protège contre le double envoi (bouton désactivé + jeton d'idempotence dans le formulaire).
4. E8 après validation : le texte du reçu, boutons "Envoyer sur WhatsApp" (lien wa.me au numéro du membre) et "Copier", puis "Nouvel encaissement".
5. E9 annulation depuis la fiche membre : motif obligatoire (10 caractères au moins), confirmation, transaction (annule = true, recalculerMembre, audit), puis texte d'annulation à envoyer au membre.

Vérification : rejouer le cas A dans l'interface donne le reçu du cahier des charges ; annuler ce versement remet le membre dans son état d'avant ; deux clics rapides ne créent qu'un versement.
