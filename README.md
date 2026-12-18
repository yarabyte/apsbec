# APSBEC Gestion

Outil web de gestion de l’association sportive APSBEC : membres, inscriptions, mensualités, cotisations exceptionnelles, dépenses, caisse et listes WhatsApp. Interface mobile d’abord, déployée sur **gestion.apsbec.org**.

Stack : Next.js 15 (App Router) · TypeScript · Tailwind · shadcn/ui · Prisma · PostgreSQL 16 · Docker sur Coolify.

## Variables d’environnement

| Variable | Exemple | Rôle |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://user:pass@host:5432/apsbec` | Connexion PostgreSQL |
| `APP_URL` | `https://gestion.apsbec.org` | URL publique (liens, cookies) |
| `UPLOAD_DIR` | `/data/uploads` | Justificatifs (hors `public/`) |
| `SEED_ADMIN_PHONE` | `6XX XX XX XX` | WhatsApp admin (seed uniquement) |
| `SEED_ADMIN_PIN` | `123456` | PIN admin 6 chiffres (seed uniquement) |
| `TZ` | `Africa/Douala` | Fuseau horaire |

Voir aussi [`.env.example`](.env.example). Ne jamais committer `.env`.

## Développement local

```bash
cp .env.example .env
# Ajuster DATABASE_URL, SEED_ADMIN_PHONE, SEED_ADMIN_PIN

npm ci
npx prisma migrate dev
npm run db:seed
npm run dev
```

Vérifications : `npm run lint`, `npm run typecheck`, `npm test`.

## Application installable (PWA)

L’outil est une PWA : après déploiement en HTTPS (`gestion.apsbec.org`), les membres l’ajoutent à l’écran d’accueil (icône APSBEC, mode plein écran).

### Android (Chrome)

1. Ouvrir le site dans Chrome.
2. Toucher **Installer l’application** sur le bandeau (ou menu ⋮ → « Installer l’appli » / « Ajouter à l’écran d’accueil »).

### iPhone / iPad (Safari)

1. Ouvrir le site dans **Safari** (pas depuis un autre navigateur).
2. Toucher **Partager** → **Sur l’écran d’accueil** → **Ajouter**.
3. Le bandeau dans l’app rappelle ces étapes si besoin.

Régénérer les icônes (192, 512, maskable, apple 180) :

```bash
node scripts/icons.mjs
```

## Déploiement sur Coolify

### 1. PostgreSQL 16

Dans Coolify, créer un service **PostgreSQL 16**. Noter l’URL interne (ex. `postgresql://…@postgres:5432/apsbec`) : c’est `DATABASE_URL`.

### 2. Application (Dockerfile)

1. Créer une application depuis le dépôt Git privé `yarabyte/apsbec`, branche `main`, build **Dockerfile**.
2. Variables d’environnement :

   - `DATABASE_URL` = URL interne PostgreSQL
   - `APP_URL=https://gestion.apsbec.org`
   - `UPLOAD_DIR=/data/uploads`
   - `SEED_ADMIN_PHONE` / `SEED_ADMIN_PIN` (utilisés seulement pour le seed manuel)
   - `TZ=Africa/Douala`

3. Volume persistant monté sur `/data/uploads`.
4. Port exposé : `3000`. La commande de démarrage du Dockerfile exécute `prisma migrate deploy` puis `node server.js`.
5. Healthcheck : `/api/health` (SELECT 1).

### 3. Domaine et DNS

1. Dans Coolify, attacher le domaine `gestion.apsbec.org` à l’application (HTTPS géré par Coolify).
2. Chez le registrar : enregistrement **A** `gestion.apsbec.org` → IP publique du serveur Coolify.

### 4. Premier lancement (seed)

Le seed **ne s’exécute pas** au démarrage du conteneur (image de production allégée). Après le premier déploiement réussi, depuis une machine de confiance qui a Node 20, le dépôt, et l’accès réseau à PostgreSQL Coolify :

```bash
export DATABASE_URL="postgresql://…@…:5432/apsbec"   # URL joignable depuis cette machine
export SEED_ADMIN_PHONE="6XX XX XX XX"
export SEED_ADMIN_PIN="123456"
npm ci
npx prisma migrate deploy   # déjà fait au démarrage du conteneur ; inoffensif si à jour
npm run seed:prod
```

Cela crée les réglages, les tarifs au 1er janvier 2027, les catégories de dépenses et le compte admin.

### 5. Import des anciens membres (optionnel)

Même contexte que le seed (Node + `DATABASE_URL`). CSV séparateur `;` : `nom;prenom;telephone;date_naissance;solde_ouverture`

```bash
npm run import:membres -- chemin/membres.csv pins-a-transmettre.csv
```

Membres créés en `ACTIF`, `moisAdhesion` 2027-01-01, PIN provisoire dans le fichier de sortie (à transmettre puis supprimer). Les imputations sont recalculées.

## Sauvegardes

| Cible | Fréquence | Où |
| --- | --- | --- |
| PostgreSQL | Quotidienne | Sauvegarde Coolify + copie hors serveur |
| Volume `/data/uploads` | Hebdomadaire | Export du volume hors serveur |

### Restauration (à tester une fois)

1. **Base** : restaurer le dump PostgreSQL Coolify sur une instance de test (ou en production hors heures), vérifier `SELECT count(*) FROM "Membre"` et la connexion admin.
2. **Justificatifs** : remonter l’archive du volume sur `/data/uploads`, vérifier qu’une dépense avec photo s’affiche via `/api/justificatifs/[id]`.
3. Confirmer `/api/health` → 200.

Documenter la date du test de restauration dans les notes d’exploitation de l’association.

## Mises à jour

1. Pousser sur `main` (`git push origin main`).
2. Coolify redéploie (webhook Git ou redéploiement manuel).
3. Au démarrage : `prisma migrate deploy` applique les migrations, puis l’app démarre.
4. Ne pas relancer `seed:prod` (idempotent pour l’admin/tarifs, mais inutile à chaque déploiement).

## Scripts utiles

| Script | Rôle |
| --- | --- |
| `npm run seed:prod` | Seed production (manuel, une fois) |
| `npm run import:membres -- fichier.csv` | Import CSV + fichier PIN |
| `npm run db:migrate` | Migrations en local |
| `npm test` | Tests Vitest |
