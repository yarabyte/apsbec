# P1 — Socle du projet et coque mobile

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Initialise le projet "apsbec-gestion" dans le dossier courant (Next.js 15, App Router, TypeScript, Tailwind, ESLint, dossier src, alias @/*).
Le dossier contient déjà .cursor/, docs/, prompts/, public/logo.svg et README.md : create-next-app refuse un dossier non vide, donc génère l'application dans un dossier temporaire puis déplace ses fichiers ici, sans écraser ces éléments.

1. Ajoute shadcn/ui et seulement ces composants : button, input, label, card, badge, dialog, drawer, select, form, sonner, tabs, table, skeleton, separator.
2. Définis les couleurs APSBEC en variables CSS (primary = #279F14, destructive = #ED1212, warning = #F9D500, accent = #005523, foreground = #231111). Police Inter via next/font.
3. next.config : output "standalone".
4. Scripts package.json : typecheck (tsc --noEmit), test (vitest run), db:migrate, db:seed. Installe vitest.
5. Crée la coque mobile dans src/components/app-shell : un en-tête compact (logo 32 px + titre de la page) et un composant BottomNav qui reçoit une liste d'onglets (icône lucide, libellé, href) et met en évidence l'onglet actif. Le contenu a une marge basse pour ne pas passer sous la barre, et la barre respecte env(safe-area-inset-bottom).
6. Ajoute public/manifest.webmanifest (name "APSBEC Gestion", short_name "APSBEC", theme_color #279F14, background_color #FFFFFF, display standalone, start_url /). Génère des icônes PNG 192 et 512 à partir de public/logo.svg avec un script node utilisant sharp (scripts/icons.mjs). Ajoute les balises meta pour l'installation sur iPhone et Android.
7. Écris un Dockerfile multi-étapes (deps, build, runner en node:20-alpine, utilisateur non root). Le runner copie .next/standalone, .next/static, public et prisma, installe la CLI prisma, et démarre avec "npx prisma migrate deploy && node server.js". Ajoute .dockerignore et .env.example (DATABASE_URL, APP_URL, UPLOAD_DIR, SEED_ADMIN_PHONE, SEED_ADMIN_PIN, TZ).
8. Page d'accueil provisoire qui affiche la coque avec 4 onglets factices.

Vérification : npm run build passe ; l'outil de développement du navigateur en vue iPhone SE (375 px) montre l'en-tête, le contenu et la barre d'onglets sans débordement horizontal.
