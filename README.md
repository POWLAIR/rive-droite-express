# Rive Droite Express

Livraison à vélo cargo en moins de deux heures sur la rive droite de Bordeaux (entreprise fictive). Projet d'algorithmie comparative, M2 Dev Manager Full Stack, EFREI Bordeaux, 2026-2027 (sujet 2).

Question du client : peut-on promettre deux heures, et à partir de combien de commandes par heure la promesse ne tient-elle plus ?

## Les quatre briques

| # | Brique | Famille | Approches comparées |
| --- | --- | --- | --- |
| 1 | Rattacher l'adresse (p95 < 50 ms) | Retrouver | Levenshtein, trigrammes en mémoire, pg_trgm |
| 2 | Attribuer la commande | Ordonner et prioriser | tas binaire, file à seaux, tas de taille K, quickselect |
| 3 | Calculer un temps de trajet | Parcourir un réseau | Dijkstra simple, Dijkstra avec tas, A* |
| 4 | Insérer et charger | Optimiser sous contrainte | insertion + 2-opt, recuit simulé, glouton, programmation dynamique |

## Les trois échelles

| Échelle | Représente | Commandes | Coursiers |
| --- | --- | --- | --- |
| Petite | une heure de pointe sur un quartier | 600 | 10 |
| Moyenne | une journée sur Bordeaux | 3 000 | 40 |
| Grande | une journée de soldes sur la métropole | 9 000 | 120 |

## Démarrer

Prérequis : Node 20+, pnpm, Docker (pour pg_trgm).

```bash
pnpm install
pnpm generate 2026 petite   # données dans data/petite/ (à venir)
pnpm check                  # lint + typecheck + tests
docker compose up -d db     # PostgreSQL pour la brique 1
```

La commande unique de mesure et la machine de référence seront précisées ici avec le premier benchmark.

## Organisation du dépôt

```
FICHE_DE_CADRAGE.md   équipe, sujet, briques, prédictions, premier sprint
BACKLOG.md            tickets de chaque sprint
src/                  une brique par dossier
bench/                générateur de données et mesures
tests/                instance de référence de chaque brique, cas extrêmes
adr/                  un ADR par brique (0001 : choix du langage)
JOURNAL_IA.md         par brique : demandé, gardé, rejeté, erreur de l'IA
conversations-ia/     rapports d'usage de chaque conversation avec l'IA
docs/conception.md    dossier de conception ; GLOSSARY.md : vocabulaire
ressource/            sujets et prompts fournis par le cours
scripts/              export des conversations Claude Code
```

## Conversations avec l'IA

`pnpm export:conversation` écrit un rapport Markdown (résumé, tokens, outils utilisés, fichiers touchés, échanges) dans `conversations-ia/`. `--all` exporte toutes les sessions du projet. À lancer et commiter à chaque séance.
