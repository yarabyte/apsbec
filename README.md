# APSBEC Gestion — kit de démarrage pour Cursor

Ce kit sert à construire **gestion.apsbec.org** avec Cursor. C'est l'outil web de gestion de l'APSBEC : membres, inscriptions annuelles, mensualités, cotisations exceptionnelles, dépenses, caisse et listes WhatsApp. Il est pensé d'abord pour le téléphone.

Stack : Next.js 15 (App Router) · TypeScript · Tailwind · shadcn/ui · Prisma · PostgreSQL 16 · déploiement Docker sur Coolify.

## Contenu du kit

```
apsbec-kit/
├── README.md                     ← ce fichier
├── .cursor/rules/apsbec.mdc      ← règles permanentes (prompt P0), lues par Cursor à chaque demande
├── docs/cahier-des-charges.md    ← spécification complète : règles de gestion, écrans, modèle de données
├── prompts/P01 … P14             ← un prompt par étape, à donner dans l'ordre
└── public/logo.svg               ← logo de l'association
```

## Prérequis sur ton poste

- Node.js 20 ou plus récent et npm
- Docker, pour une base PostgreSQL locale :
  `docker run -d --name apsbec-db -e POSTGRES_PASSWORD=apsbec -e POSTGRES_DB=apsbec -p 5432:5432 postgres:16`
- Cursor, en mode Agent
- Un dépôt Git privé `apsbec-gestion`, pour le déploiement Coolify

## Démarrage

1. Dézippe le kit et ouvre le dossier `apsbec-kit` dans Cursor. Il devient la racine du projet : le prompt P1 crée l'application Next.js directement dedans.
2. Vérifie que `.cursor/rules/apsbec.mdc` apparaît dans Cursor, sous Settings → Rules. Ces règles s'appliquent à toutes les demandes.
3. Lance `git init` et fais un premier commit du kit.
4. Pour chaque prompt, de P01 à P14 :
   - ouvre une **nouvelle conversation** Agent ;
   - colle tout le texte du fichier qui suit la ligne `---` ;
   - laisse l'agent travailler, puis fais toi-même la **Vérification** écrite à la fin du prompt ;
   - si elle est verte, fais un commit (`git commit -m "P03 moteur de calcul"`), sinon demande à l'agent de corriger dans la même conversation.

## Les étapes

| Prompt | Étape | Ce qui doit marcher à la fin |
| --- | --- | --- |
| P01 | Socle du projet et coque mobile | Build OK, coque lisible à 375 px |
| P02 | Base de données, seed, utilitaires | Migration et seed passent, tests phone et money verts |
| P03 | **Moteur de calcul** | Tous les tests du moteur verts (cas A à F et cas limites) |
| P04 | Inscription publique, connexion, sessions | Inscription, connexion par PIN, blocage après 5 échecs |
| P05 | Validation des inscriptions, membres, fiche | Fiche avec grille des 12 mois, 200 membres en moins de 300 ms |
| P06 | Encaisser, reçu, annulation | Cas A rejoué dans l'interface, reçu WhatsApp conforme |
| P07 | Statuts et solde d'ouverture | Suspension, démission, reprise d'un ancien membre |
| P08 | Cotisations exceptionnelles | Collecte ciblée, sans effet sur les mensualités |
| P09 | Dépenses, justificatifs, caisse | Photo compressée, validation par le président, solde juste |
| P10 | Listes WhatsApp | Liste des cotisations et liste exceptionnelle prêtes à coller |
| P11 | Espace membre | Le membre ne voit que ses données |
| P12 | Réglages, comptes du bureau, journal | Changement de tarif sans effet sur le passé |
| P13 | Finitions mobile et tests de bout en bout | 3 tests Playwright verts en vue mobile |
| P14 | Déploiement Coolify | Image Docker qui répond sur /api/health |

**Ne passe pas à P04 tant que P03 n'est pas entièrement vert.** Tout le reste repose sur le moteur de calcul. Une erreur dans ce module fausse chaque montant affiché, chaque reçu et chaque liste.

## Règles de gestion en bref

Le détail et les exemples chiffrés sont dans `docs/cahier-des-charges.md`, section « Règles de gestion ».

- **Montants par défaut** : inscription annuelle de 5 000 FCFA et mensualité de 2 000 FCFA. L'admin peut les changer, avec effet au 1er d'un mois futur uniquement.
- **Ordre d'imputation d'un versement** :
  1. l'inscription de l'année en cours ;
  2. les dettes, de la plus ancienne à la plus récente ;
  3. l'avance sur les mois suivants.
- **Exemple** : un membre qui n'a pas payé l'inscription 2027 et doit 2 mois verse 10 000. Il paie 5 000 d'inscription, 4 000 pour les 2 mois, et 1 000 en avance sur le 3e mois.
- **Jour limite** : réglable, 10 par défaut. Le mois en cours ne compte en retard qu'à partir du lendemain de ce jour.
- **Suspension** : rien n'est dû pendant la suspension. Si le membre est actif au moins un mois dans l'année, l'inscription de l'année reste due en entier.
- **Ancien membre** : il entre dans l'outil avec janvier 2027 comme mois d'adhésion. Tout ce qu'il devait avant va dans son solde d'ouverture.

## Mise en production

Le prompt P14 rédige le README technique de l'application et un script d'import des anciens membres depuis un CSV. Il fixe aussi les étapes Coolify :

1. Créer un service PostgreSQL 16.
2. Créer l'application en build Dockerfile, avec un volume persistant monté sur `/data/uploads`.
3. Ajouter un enregistrement DNS A `gestion.apsbec.org` vers l'IP du serveur Coolify.
4. Lancer le seed une seule fois.
5. Activer les sauvegardes quotidiennes de la base.

Avant d'envoyer le lien d'inscription dans le groupe WhatsApp, coche toute la liste « Recette avant mise en service » à la fin du cahier des charges.
