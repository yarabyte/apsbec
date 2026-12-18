# P4 — Inscription publique, connexion et sessions

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis les sections "Rôles et droits d'accès", "Parcours et écrans" (E1, E2) et "Sécurité".

1. src/lib/auth : création de session (jeton de 32 octets aléatoires, stocké haché en SHA-256 dans Session), cookie "apsbec_session" httpOnly, secure, SameSite=Lax ; durée 30 jours si le compte n'a que le rôle MEMBRE, 12 heures sinon. getSession(), requireSession(), requireRole(...roles), logout().
2. PIN : hachage argon2id. PIN de 4 à 6 chiffres pour un membre ; 6 chiffres exigés si le compte a ADMIN, TRESORIER ou PRESIDENT. Après 5 échecs, bloqueJusqua = maintenant + 15 min.
3. E1 /inscription (public, mobile) : logo, nom, prénom, numéro WhatsApp, date de naissance (3 listes jour/mois/année plutôt qu'un calendrier), PIN et confirmation (inputmode numeric, masqués), case "J'accepte que mes informations servent à la gestion de l'APSBEC". Champ piège invisible "site". Limite de 5 envois par heure et par IP (compteur en mémoire, suffisant pour une instance). Numéro déjà connu : message "Ce numéro est déjà inscrit, contactez le trésorier". Crée le membre en EN_ATTENTE. Écran de fin : "Demande envoyée. Le trésorier va la valider."
4. E2 /connexion : numéro + PIN ; un compte EN_ATTENTE voit "Votre inscription n'est pas encore validée" ; REFUSE et DEMISSIONNAIRE ne peuvent pas se connecter. Redirection après connexion : /accueil si le compte a un rôle du bureau, sinon /ma-situation.
5. middleware.ts : protège tout sauf /inscription, /connexion, les fichiers statiques et le manifest.
6. BottomNav alimentée selon les rôles (tableau "Onglets par rôle"). Un compte avec plusieurs rôles reçoit l'union, limitée à 5 onglets, dans cet ordre : Accueil, Membres, Encaisser, Caisse, Listes, Dépenses à valider, Réglages ; les onglets en trop vont dans un menu "Plus".

Vérification : inscription puis connexion refusée (en attente) ; connexion de l'admin du seed ; 5 PIN faux bloquent le compte ; un compte MEMBRE qui ouvre /reglages reçoit une page 403.
