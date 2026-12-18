# P2 — Base de données, seed et utilitaires

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis la section "Modèle de données" de docs/cahier-des-charges.md.

1. Installe prisma et @prisma/client. Copie le schéma tel quel dans prisma/schema.prisma (provider postgresql). Crée la migration initiale "init".
2. src/lib/db.ts : PrismaClient en singleton (pas de nouvelle instance au rechargement en développement).
3. prisma/seed.ts, idempotent (upsert) : Reglages id=1 ; tarifs INSCRIPTION 5000 et MENSUALITE 2000 avec dateEffet 2027-01-01 ; catégories de dépenses (Matériel sportif, Location terrain, Transport, Rafraîchissements, Communication, Événement, Divers) ; compte admin depuis SEED_ADMIN_PHONE et SEED_ADMIN_PIN avec roles [ADMIN, TRESORIER, MEMBRE], statut ACTIF, moisAdhesion 2027-01-01. Le PIN est haché avec @node-rs/argon2.
4. src/lib/phone.ts : normalizePhone(input) renvoie "+237" suivi de 9 chiffres. Accepte "6XX XX XX XX", "2376XXXXXXXX", "+237 6XX...", "00237..." ; lève une erreur sinon. formatPhone() pour l'affichage "+237 6XX XX XX XX".
5. src/lib/money.ts : formatFCFA(n) → "10 000 FCFA" (espace insécable), parseMontant(texte) qui refuse les décimales et les valeurs négatives.
6. src/lib/dates.ts, fuseau Africa/Douala : todayDouala(), firstOfMonth(d), addMonths(d, n), monthKey(d) → "2027-03", moisLabel(d) → "Mars 2027", formatDate(d) → "05/03/2027".

Vérification : tests Vitest pour phone, money et dates (au moins 6 cas pour phone) ; npx prisma migrate dev et npx prisma db seed passent sur une base locale.
