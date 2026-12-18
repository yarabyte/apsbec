# P14 — Déploiement sur Coolify

> Copie tout le texte sous la ligne dans Cursor (mode Agent), dans une nouvelle conversation.

---

Lis "Déploiement sur Coolify".

1. Vérifie le Dockerfile : build reproductible, image finale sous 250 Mo, utilisateur non root, HEALTHCHECK sur /api/health (nouvelle route qui fait un SELECT 1).
2. Le seed ne s'exécute pas au démarrage : ajoute un script npm "seed:prod" documenté dans le README.
3. Rédige README.md : variables d'environnement, étapes Coolify (service PostgreSQL 16, application Dockerfile, volume /data/uploads, domaine gestion.apsbec.org, enregistrement DNS A), premier lancement (seed), sauvegardes (PostgreSQL quotidien dans Coolify, volume hebdomadaire), procédure de restauration testée une fois, mise à jour (push sur main → redéploiement).
4. Ajoute un script scripts/import-membres.ts qui lit un CSV (nom;prenom;telephone;date_naissance;solde_ouverture) et crée les anciens membres en ACTIF, moisAdhesion 2027-01-01, avec un PIN provisoire aléatoire listé dans un fichier de sortie à transmettre aux membres, puis recalcule leurs imputations.

Vérification : docker build puis docker run en local avec une base PostgreSQL répond sur /api/health.
