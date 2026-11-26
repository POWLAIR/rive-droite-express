# Conception — Rive Droite Express

> Sujet 2 du rendu 2 « Algorithmie comparative » (EFREI Bordeaux, M2 Dev Manager Full Stack, 2026-2027). Cahier des charges : `ressource/EFREI_AlgoComparative_CDC2_RiveDroiteExpress.pdf`. Règles communes : `ressource/EFREI_AlgoComparative_Rendu2_Projet_v3.pdf`.

## Vision et périmètre

Rive Droite Express est une start-up fictive de livraison à vélo cargo sur la rive droite de Bordeaux. Promesse : une commande passée en ligne est livrée en moins de deux heures, sans batch de nuit (40 vélos, 3 000 commandes par jour, dont 600 entre 18h et 19h).

Question de la fondatrice : « Peut-on promettre deux heures ? À partir de combien de commandes par heure la promesse ne tient-elle plus ? »

Utilisateur : une équipe de deux étudiants (développement en parallèle) ; le client fictif est la fondatrice, devant un public non technique le 5 mars 2027.

Principes :

- Chaque brique compare au moins deux approches par la mesure, aux trois échelles ; la décision s'écrit dans un ADR.
- La prédiction s'écrit dans `FICHE_DE_CADRAGE.md` avant toute mesure.
- Les choix (approches, prédictions, seuils) sont ceux de l'équipe ; l'IA aide, ne décide pas.
- Données reproductibles : générateur à graine fixe.
- Tickets verticaux : chaque brique a un responsable et peut avancer seule.

Hors périmètre V1 : créneaux de livraison choisis, pont fermé aux vélos, pluie (ralentissement de 20 %). Ces approfondissements viennent après les quatre briques.

## Fonctionnalités

### Brique 1 — Rattacher l'adresse (Retrouver)

Retrouver l'adresse tapée (fautes comprises) dans le référentiel du cours, p95 < 50 ms. Approches : force brute + Levenshtein, index de trigrammes en mémoire, index PostgreSQL pg_trgm.

### Brique 2 — Attribuer la commande (Ordonner et prioriser)

Ordonner les commandes par heure limite, puis proposer les cinq coursiers disponibles les plus proches. Approches : tas binaire, file à seaux par quart d'heure, tri ; tas de taille K, quickselect.

### Brique 3 — Calculer un temps de trajet (Parcourir un réseau)

Temps de trajet entre deux points du réseau routier du cours. Approches : matrice, listes d'adjacence ou tableaux compacts ; Dijkstra simple, Dijkstra avec tas, A*.

### Brique 4 — Insérer et charger (Optimiser sous contrainte)

Insérer la commande dans la tournée en cours d'un coursier puis vérifier qu'elle tient dans sa caisse. Approches : insertion au meilleur endroit puis 2-opt, recuit simulé ; glouton par ratio, programmation dynamique, backtracking.

### Générateur de données (`bench/`)

Commande unique `générer <graine> <échelle>`, JSON dans `data/<échelle>/`. Échelles : petite 600 commandes / 10 coursiers, moyenne 3 000 / 40, grande 9 000 / 120. Cas limites dès la petite échelle : adresse inexistante, deux commandes à la même adresse dans la même minute, commande plus volumineuse que toutes les caisses, deux commandes à la même heure limite.

## Architecture technique

- Langage : TypeScript (Node 20+), gestionnaire pnpm, tests Vitest.
- Base : PostgreSQL via Docker Compose, uniquement pour l'approche pg_trgm de la brique 1.
- Une brique par dossier `src/<brique>/`, interface commune par brique pour brancher chaque approche, benchmark partagé dans `bench/`.
- Mesures : p95 aux trois échelles, fichiers de résultats dans `bench/`.
- Dépôt : structure imposée (README, FICHE_DE_CADRAGE, BACKLOG, src, bench, tests, adr, JOURNAL_IA, conversations-ia).

Voir `adr/0001-typescript-node.md`.

## Modèle de données

- Commande : identifiant, horodatage, adresse tapée, adresse attendue, heure limite (+2 h), volume en litres, montant en euros (volume et montant tirés à part).
- Coursier : identifiant, point de départ sur le réseau, capacité de caisse en litres.
- Adresses et réseau routier : fournis par le dépôt du cours, en lecture seule.

## Parcours

1. Une commande arrive : rattachement de l'adresse (brique 1).
2. Elle est priorisée par heure limite, cinq coursiers proches proposés (briques 2 et 3).
3. Elle est insérée dans la tournée d'un coursier, capacité vérifiée (brique 4).
4. Le banc mesure le p95 et le seuil de commandes par heure où la promesse de deux heures casse.

## Sécurité et données

Aucun secret ni donnée réelle dans le dépôt ni dans les conversations IA. Chaque paquet proposé par l'IA se vérifie avant installation. Dépôt public : voir les décisions.

## Outillage Claude

À compléter après `recommend_setup`.

## Roadmap

| Phase | Nom | Contenu | Critère de fin |
| --- | --- | --- | --- |
| 1 | Socle | Dépôt public, outillage Claude, squelette `src/` `bench/` `tests/` `adr/`, fiche de cadrage | Dépôt poussé avec `FICHE_DE_CADRAGE.md` (ven. 27 nov. 2026) |
| 2 | POC | Générateur, instance de référence par brique, une approche par brique de bout en bout | `générer` + tests de référence verts, POC bout en bout (déc.-janv.) |
| 3 | Briques 1 et 2 | Deuxième approche, mesures, ADR | ADR 1 et 2 signés (lun. 8 fév. 2027) |
| 4 | Briques 3 et 4 | Idem, application assemblée et mesurée | ADR 3 et 4, seuil de commandes par heure mesuré (mar. 9 fév. 2027) |
| 5 | Rendu et pitch | Documentation, journal IA, conversations-ia | Dernier commit (lun. 1er mars 2027, 23h59) |

Une phase démarre quand le critère de la précédente est rempli.

## Risques et questions ouvertes

| Risque | Parade |
| --- | --- |
| Blocage entre les deux équipiers | Une brique = un responsable, interfaces figées dès le sprint 1 |
| Mesures non rejouables | Graine fixe, mêmes machine et commandes dans le README |
| Référentiel d'adresses et réseau routier du cours absents du dépôt | Les récupérer dans le dépôt du cours avant le POC |

Décisions prises :

- TypeScript + Node + PostgreSQL (Docker), voir ADR 0001.
- Dépôt public sous le compte GitHub POWLAIR, `ressource/` inclus à la demande de l'utilisateur.
- Équipe de deux : deux briques chacun.

Questions ouvertes :

- [ ] Qui prend quelles briques ? (propositions : 1+2 et 3+4)
- [ ] Nom de l'équipe et du second équipier
- [ ] Où est le dépôt du cours (adresses, réseau) ?

## Références

- `ressource/FICHE_DE_CADRAGE.md`, `ressource/PROMPT_GENERATEUR.md`
