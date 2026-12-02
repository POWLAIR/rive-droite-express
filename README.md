# Rive Droite Express

Livraison à vélo cargo en moins de deux heures sur la rive droite de Bordeaux (entreprise fictive). Projet d'algorithmie comparative, M2 Dev Manager Full Stack, EFREI Bordeaux, 2026-2027 (sujet 2). Équipe : Lenny JEAN-BAPTISTE (briques 1 et 2), Paul CLAVERIE (briques 3 et 4).

Question du client : peut-on promettre deux heures, et à partir de combien de commandes par heure la promesse ne tient-elle plus ? Notre prédiction et la méthode de mesure sont dans `FICHE_DE_CADRAGE.md`, qui fait foi.

## Les quatre briques

| # | Brique | Critère d'acceptation | Approches comparées |
| --- | --- | --- | --- |
| 1 | Rattacher l'adresse (Retrouver) | p95 < 50 ms par recherche | force brute + Levenshtein, trigrammes en mémoire, pg_trgm |
| 2 | Attribuer la commande (Ordonner et prioriser) | p95 < 5 ms par commande | file : tas binaire, file à seaux, tri complet ; top 5 : tas de taille K, quickselect |
| 3 | Calculer un temps de trajet (Parcourir un réseau) | p95 ≤ 8 ms par appel | réseau : matrice, listes d'adjacence, tableaux compacts ; Dijkstra simple, Dijkstra avec tas, A* |
| 4 | Insérer et charger (Optimiser sous contrainte) | p95 < 50 ms par commande | tournée : insertion + 2-opt, recuit simulé, Held-Karp ; chargement : glouton, programmation dynamique, backtracking |

## Les trois échelles

Un dépôt unique à La Bastide (place Stalingrad), d'où partent tous les coursiers. Chaque échelle est un disque centré sur le dépôt, réduit à la plus grande composante fortement connexe du réseau.

| Échelle | Territoire | Représente | Commandes | Coursiers |
| --- | --- | --- | --- | --- |
| Petite | disque de 2 km | une heure de pointe sur un quartier | 600 en une heure | 10 |
| Moyenne | disque de 6 km | une journée sur Bordeaux | 3 000, dont 600 à l'heure de pointe | 40 |
| Grande | toute la métropole | une journée de soldes | 9 000, dont 1 800 à l'heure de pointe | 120 |

Les adresses et le réseau routier viennent du [dépôt du cours](https://github.com/Alexandre-stoppini/Algo-Comparative-EFREI-2026-2027) (dossier `data/referentiel/`). Les commandes et les coursiers sortent de notre générateur, graine 2026. Les données, téléchargées et générées, restent dans `data/`, qui n'est pas versionné.

### Sources et licences des données

- **Adresses** : Base Adresse Nationale, département de la Gironde, version du 29 octobre 2026, sous [Licence Ouverte 2.0 (Etalab)](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Source : https://adresse.data.gouv.fr/data/ban/adresses/latest/csv/adresses-33.csv.gz, réduite à Bordeaux Métropole par le dépôt du cours.
- **Réseau routier** : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), sous [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Extrait de la Gironde du 29 octobre 2026, préparé par le dépôt du cours. Les disques que nous en découpons sont des bases de données dérivées, sous la même licence ODbL 1.0.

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
FICHE_DE_CADRAGE.md   équipe, sujet, briques, prédictions, premier sprint (fait foi)
BACKLOG.md            tickets de chaque sprint
src/                  une brique par dossier ; types partagés dans src/types.ts
bench/                générateur de données et mesures
tests/                instance de référence de chaque brique, cas extrêmes
adr/                  un ADR par brique (0000 : gabarit, 0001 : choix du langage)
data/                 données générées (non versionnées)
JOURNAL_IA.md         par brique : demandé, gardé, rejeté, erreur de l'IA
conversations-ia/     rapports d'usage de chaque conversation avec l'IA
docs/conception.md    dossier de conception ; GLOSSARY.md : vocabulaire
ressource/            sujets et prompts fournis par le cours
scripts/              export des conversations Claude Code
```

## Conversations avec l'IA

`pnpm export:conversation` écrit un rapport Markdown (résumé, tokens, outils utilisés, fichiers touchés, échanges) dans `conversations-ia/`. `--all` exporte toutes les sessions du projet. À lancer et commiter à chaque séance.
