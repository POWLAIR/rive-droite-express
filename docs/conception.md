# Conception — Rive Droite Express

> Sujet 2 du rendu 2 « Algorithmie comparative » (EFREI Bordeaux, M2 Dev Manager Full Stack, 2026-2027). Cahier des charges : `ressource/EFREI_AlgoComparative_CDC2_RiveDroiteExpress.pdf`. Règles communes : `ressource/EFREI_AlgoComparative_Rendu2_Projet_v3.pdf`.
>
> **La fiche de cadrage (`FICHE_DE_CADRAGE.md`) fait foi.** Ce document la résume pour le développement ; en cas d'écart, on corrige ce document. Vocabulaire : `GLOSSARY.md`.

## Vision et périmètre

Rive Droite Express est une start-up fictive de livraison à vélo cargo sur la rive droite de Bordeaux. Promesse : une commande passée en ligne est livrée en moins de deux heures, sans batch de nuit (40 vélos, 3 000 commandes par jour, dont 600 entre 18h et 19h).

Question de la fondatrice : « Peut-on promettre deux heures ? À partir de combien de commandes par heure la promesse ne tient-elle plus ? »

Utilisateur : une équipe de deux étudiants (développement en parallèle) ; le client fictif est la fondatrice, devant un public non technique le 5 mars 2027.

Prédiction (fiche §2) : avec 40 vélos, la promesse tient jusqu'à 160 à 200 commandes par heure, pas aux 600 du pic ; il faudrait 130 à 150 vélos pour le pic. Nos tournées visent + 5 à 10 % de commandes par vélo et par heure face à l'insertion seule.

Principes :

- Chaque brique compare au moins deux approches par la mesure, aux trois échelles ; la décision s'écrit dans un ADR.
- La prédiction s'écrit dans `FICHE_DE_CADRAGE.md` avant toute mesure.
- Les choix (approches, prédictions, seuils) sont ceux de l'équipe ; l'IA aide, ne décide pas.
- Données reproductibles : générateur à graine fixe (2026).
- Tickets verticaux : chaque brique a un responsable et peut avancer seule.
- Les algorithmes jouent sur la promesse par la qualité des tournées et des chargements, pas par leur vitesse. Les critères en millisecondes servent l'expérience client : une commande confirmée en moins d'une seconde.

Hors périmètre V1 : créneaux de livraison choisis, pont fermé aux vélos, pluie (ralentissement de 20 %). Ces approfondissements viennent après les quatre briques.

## Le terrain : dépôt unique et échelles en disques

- Un dépôt unique à La Bastide, près de la place Stalingrad : le carrefour d'identifiant d'origine 21875 (44.840753, -0.559523), le plus proche du centroïde des 27 adresses BAN de la place, parmi ceux de la plus grande composante fortement connexe de la grande échelle. Tous les coursiers en partent et y reviennent.
- Chaque échelle est un disque centré sur le dépôt, découpé dans le référentiel et le réseau du cours. Un carrefour est dans le disque par sa propre position ; un tronçon est gardé si ses deux bouts y sont et s'il est ouvert au vélo cargo ; on ne garde que la plus grande composante fortement connexe de ces tronçons. Une adresse est gardée si elle est dans le disque et si son carrefour le plus proche (calculé par le découpage, parmi tous les carrefours du disque) est dans la composante. La grande échelle est réduite de la même façon.
- Une seule fonction de distance : la projection équirectangulaire locale centrée sur le dépôt, en mètres. Elle sert aux disques, au carrefour le plus proche, aux tranches de distance et à l'heuristique d'A*.

| Échelle | Territoire | Commandes | Coursiers |
| --- | --- | --- | --- |
| Petite | disque de 2 km : une heure de pointe sur un quartier | 600 en une heure | 10 |
| Moyenne | disque de 6 km : une journée sur Bordeaux | 3 000, dont 600 à l'heure de pointe | 40 |
| Grande | tout le référentiel : une journée de soldes sur la métropole | 9 000, dont 1 800 à l'heure de pointe | 120 |

Adresses et carrefours des disques de 2 et 6 km : à reporter dans la fiche après le premier découpage. Grande échelle : 229 329 adresses, 46 565 carrefours, 111 288 tronçons orientés dont 110 325 ouverts au vélo cargo ; 45 590 carrefours dans la plus grande composante fortement connexe des tronçons vélo.

## Fonctionnalités

Critères d'acceptation : chaque p95 se mesure aux trois échelles. Le budget d'une commande est d'une seconde, réparti en 50 ms pour la brique 1, 5 ms pour la brique 2, environ 100 appels de 8 ms au plus pour la brique 3, et 50 ms pour la brique 4.

### Brique 1 — Rattacher l'adresse (Retrouver) — Lenny

Rattacher la saisie du client à une adresse du référentiel, fautes comprises, ou dire qu'elle n'existe pas.

- Critère : p95 < 50 ms par recherche ; au moins 95 % des adresses à 2 fautes ou moins retrouvées ; aucune adresse inexistante rattachée à tort.
- Règle de rattachement :
  - normalisation : minuscules, accents retirés, abréviations développées (av → avenue, bd → boulevard), espaces compactés ;
  - découpe en numéro / voie / commune ;
  - rattachée si la voie complète (type compris) et la commune sont à une distance de Levenshtein ≤ 2, si le numéro est identique et si un seul candidat a le meilleur score ;
  - sinon : « adresse non rattachée ».
- Approches :
  - A, force brute + Levenshtein sur toutes les adresses (deux lignes au lieu de la matrice, arrêt dès que la distance dépasse 2) ;
  - B, index de trigrammes en mémoire sur les couples (voie, commune) distincts, 50 meilleurs candidats puis la règle de rattachement ; numéros vérifiés dans une Map (voie, commune) → numéros ;
  - C, pg_trgm sous PostgreSQL : index GiST sur la même colonne normalisée, `ORDER BY champ <-> $1 LIMIT 50`, plan vérifié par EXPLAIN ANALYZE, repli sur `%` sous GIN si GiST ne sert pas l'ORDER BY.
- Le banc journalise la longueur des listes parcourues et le nombre de candidats par recherche.

### Brique 2 — Attribuer la commande (Ordonner et prioriser) — Lenny

Servir d'abord la commande dont l'heure limite est la plus proche, et proposer les cinq coursiers qui seront de retour au dépôt le plus tôt.

- Critère : p95 < 5 ms par commande entrante (mise en file + top 5), hors temps de trajet. Égalités départagées par heure limite puis identifiant pour les commandes, par heure de retour puis identifiant pour les coursiers.
- La brique 2 n'appelle jamais la brique 3 : l'heure de retour d'un coursier est connue dès que sa tournée est planifiée.
- Remise en file : une commande que la brique 4 refuse chez les 5 coursiers proposés retourne en file avec son heure limite, et elle est retentée au prochain retour d'un coursier au dépôt. Sa fréquence est journalisée.
- Approches :
  - file : A, tas binaire ; B, file à seaux par quart d'heure (8 seaux sur 2 h) ; référence, tri complet de la file à chaque arrivée ;
  - top 5 : A, tas de taille K ; B, quickselect.

### Brique 3 — Calculer un temps de trajet (Parcourir un réseau) — Paul

Donner, à la demande, le temps à vélo cargo entre deux carrefours du réseau.

- Temps d'un tronçon : le réseau du cours n'a pas de champ temps ; à l'intérieur de la brique 3, `max(1, arrondi(mètres ÷ (15 km/h) × 1000))` en millisecondes entières, calculé une fois au chargement. La vitesse est uniforme dans les vraies données, et vmax reste à environ 15 km/h.
- Le point d'entrée rend des secondes entières (arrondi du total en millisecondes) à la brique 4 et à la simulation ; l'horloge, le JSON et les autres briques restent en secondes depuis minuit.
- Critère : p95 ≤ 8 ms par appel ; temps rendu exact (égal au temps minimal, une égalité d'entiers en millisecondes, dans le test de référence comme au banc). Un carrefour injoignable renvoie `Infinity` ; le banc écrit « injoignable », car `JSON.stringify(Infinity)` donne `null`.
- Les temps dépôt ↔ tout carrefour se calculent une fois au démarrage (un Dijkstra complet sur le graphe, un autre sur le graphe inversé) et se gardent en cache.
- Approches, sur deux axes :
  - représentation : matrice d'adjacence, listes d'adjacence, tableaux compacts (CSR) ;
  - algorithme : Dijkstra simple, Dijkstra avec tas, A* guidé par la distance à vol d'oiseau divisée par la vitesse maximale du réseau (vmax = maximum, sur les tronçons vélo, de distance à vol d'oiseau (départ, arrivée) / temps arrondi, avec la fonction de distance du projet ; un test vérifie que l'heuristique reste admissible). Tous s'arrêtent dès que la cible est fixée.
- Mesure : p95 sur 10 000 requêtes, plus le nombre de nœuds fixés (déterministe) ; le banc journalise vmax. Une requête servie par le cache du dépôt compte 0 nœud fixé ; le coût du cache se reporte à part (temps au démarrage, V nœuds fixés par sens).
- Le piège de la piste rapide ne vit que dans l'instance de référence (vitesse uniforme dans les vraies données) ; celui de la Garonne loin d'un pont reste réel.

### Brique 4 — Insérer et charger (Optimiser sous contrainte) — Paul

Insérer la nouvelle commande dans la tournée en cours d'un coursier sans faire rater d'heure limite, puis, au retour d'un coursier, choisir quoi charger pour son départ suivant quand la caisse ne peut pas tout prendre.

- Modèle : une tournée = dépôt → livraisons → dépôt. Le coursier part à la première de trois conditions :
  - (a) sa caisse ne peut plus prendre la commande suivante ;
  - (b) attendre davantage ferait rater l'heure limite d'une commande déjà chargée ;
  - (c) 15 minutes ont passé depuis sa première commande chargée.
- La règle de départ appartient à la brique 4, et la simulation l'appelle : pour une tournée en préparation, la brique 4 donne l'heure de départ prévue (la plus tôt entre (b) et (c)) et signale (a) quand une commande proposée ne rentre pas. La simulation planifie l'événement de départ. Interface à confirmer par Lenny.
- Écart au cahier des charges, assumé : la « tournée en cours » est la tournée en préparation au dépôt, car un colis ne peut pas rejoindre un coursier déjà parti.
- Critère tournée : toutes les heures limites tenues (contrainte dure) ; durée totale au plus 5 % au-dessus de l'optimum de Held-Karp en moyenne, pire cas reporté ; p95 < 50 ms par commande, hors temps de trajet.
- Critère chargement :
  - les commandes urgentes sont chargées d'office, départagées par heure limite puis identifiant ;
  - le reste se départage au montant, à au moins 95 % du montant optimal en moyenne, pire cas reporté ;
  - p95 < 50 ms, calculé au retour du coursier pour préparer son départ suivant, hors du chemin d'une commande ;
  - une urgente qui ne rentre pas reste en file, et devient un refus quand sa livraison à temps devient impossible ;
  - une commande plus grosse que toutes les caisses est refusée d'office.
- Approches tournée : A, insertion au meilleur endroit (testée sur les 5 coursiers proposés) puis 2-opt ; B, recuit simulé sur la tournée du coursier retenu (nombre d'itérations fixe, calibré une fois pour tenir environ 40 ms à 10 arrêts sur la machine de référence puis écrit dans la fiche ; refroidissement 0,995, graine 2026) ; référence, Held-Karp, exact avec des heures limites et candidat pour la production.
- Approches chargement : A, glouton par ratio montant / volume ; B, programmation dynamique, exacte avec des litres entiers ; référence, backtracking jusqu'à 25 candidats (au-delà « hors budget », la programmation dynamique sert de référence).
- Le seuil se mesure avec deux configurations : la plus simple (insertion seule, chargement glouton) et celle que retiendra l'ADR.

### Générateur de données (`bench/`) — Paul

Commande unique `pnpm generate <graine> <échelle>`, un fichier JSON par sorte d'objet dans `data/<échelle>/`. Deux lancements avec la même graine donnent les mêmes empreintes sha1. Il n'écrit que des données : ni index ni structure de recherche.

- Graine : 2026.
- Fautes dans le nom de la voie seulement, jamais dans le numéro : 20 % des adresses avec une faute, 5 % avec deux (lettre oubliée, en trop ou remplacée, accent oublié).
- Adresses tirées uniformément parmi celles du référentiel dans le disque de l'échelle.
- Volumes de 2 à 40 L entiers (environ 15 L en moyenne). Montants de 8 à 120 € entiers, tirés uniformément et indépendamment du volume.
- Caisses de 100, 150 ou 200 L, équiprobables.
- Profil horaire : 20 % des commandes de la journée à l'heure de pointe, aux échelles moyenne et grande ; la petite échelle est l'heure de pointe elle-même. Les autres heures ont des effectifs fixes à une unité près, le reste allant aux premières heures (moyenne : 219 à 8 h et 9 h, 218 ensuite ; grande : 655 de 8 h à 13 h, 654 ensuite).
- Cas limites dès la petite échelle, comptés dans les 600, 3 000 et 9 000 commandes :
  - une adresse inexistante, de deux sortes : un numéro trop grand (le dernier de la rue plus un tirage entre 10 et 200), une voie prise dans une autre commune, absente de celle de la commande et à plus de 2 de Levenshtein de toutes ses voies, sans faute ;
  - deux commandes à la même adresse dans la même minute ;
  - une commande plus volumineuse que toutes les caisses : 250 L ;
  - deux commandes à la même heure limite.
- Un seul point d'entrée testé : construire une échelle à partir d'un référentiel, d'un réseau et d'une graine, sur un mini référentiel et un mini réseau écrits à la main (dont un carrefour hors de la composante et un hors du disque). Les tests de `pnpm check` ne dépendent pas des données du cours.

## Mesurer le seuil

- Simulation de la journée (de l'heure de pointe à la petite échelle), avec une horloge simulée indépendante du temps de calcul. Vitesse 15 km/h, remise à la porte 3 min, chargement au dépôt 5 min.
- Seuil : le débit à partir duquel plus de 1 % des commandes de l'heure la plus chargée sont refusées. Une commande est refusée quand même un départ immédiat, seule dans la caisse, ne tient plus son heure limite.
- Recherche par dichotomie entre 0,1 × et 1 × le flux nominal, à ± 5 % près.
- Comptées à part, hors du 1 % : les adresses non rattachées et les commandes « trop loin ».
- Refus journalisés par tranche de distance au dépôt : 0-3, 3-6, 6-9, 9 km et plus.
- Deuxième dichotomie : le nombre de coursiers nécessaire au flux de l'heure de pointe de l'échelle moyenne (600 par heure).

## Architecture technique

- Langage : TypeScript (Node 20+), gestionnaire pnpm, tests Vitest, lint et format Biome.
- Base : PostgreSQL via Docker Compose, uniquement pour l'approche pg_trgm de la brique 1.
- Une brique par dossier `src/<nn>-<brique>/`. Les types de domaine et l'interface de chaque brique sont dans `src/types.ts` : chaque approche implémente l'interface de sa brique.
- Temps : un entier en secondes depuis minuit du jour simulé, dans le code et dans le JSON.
- Benchmark et générateur partagés dans `bench/`, instances de référence dans `tests/`.
- Mesures : p95 aux trois échelles, plus les compteurs de chaque brique (listes et candidats, remises en file, nœuds fixés, écart à l'optimum), dans des fichiers de résultats sous `bench/`.
- Dépôt : structure imposée (README, FICHE_DE_CADRAGE, BACKLOG, src, bench, tests, adr, JOURNAL_IA, conversations-ia).

Voir `adr/0001-typescript-node.md`.

## Modèle de données

- Adresse (référentiel, lecture seule) : identifiant d'origine, numéro, voie, commune, carrefour le plus proche.
- Réseau routier (lecture seule) : carrefours et tronçons orientés, avec longueur, temps et ouverture au vélo cargo.
- Dépôt : son carrefour.
- Commande : identifiant, horodatage de passage, saisie, adresse attendue (absente pour une adresse inexistante), heure limite (+2 h), volume en litres, montant en euros (volume et montant tirés à part). Une fois rattachée, elle porte l'adresse retenue et donc son carrefour de livraison.
- Coursier : identifiant, capacité de caisse en litres. Il part toujours du dépôt.
- Tournée : le coursier, ses commandes dans l'ordre de livraison, son heure de départ et son heure de retour au dépôt.

## Parcours

1. Une commande arrive : sa saisie est rattachée à une adresse (brique 1), sinon elle est comptée « adresse non rattachée ».
2. Elle entre dans la file par heure limite ; la brique 2 propose les cinq coursiers de retour au dépôt le plus tôt.
3. La brique 4 l'insère dans la tournée en cours de l'un d'eux, en s'appuyant sur les temps de trajet de la brique 3. Si aucun ne peut la prendre, elle est remise en file.
4. Au départ d'un coursier, la brique 4 choisit le chargement.
5. Le banc mesure les p95 et le seuil de commandes par heure où la promesse de deux heures casse.

## Sécurité et données

Aucun secret ni donnée réelle dans le dépôt ni dans les conversations IA. Chaque paquet proposé par l'IA se vérifie avant installation. Les données générées (`data/`) ne sont pas versionnées. Dépôt public : voir les décisions.

## Outillage Claude

Installé avec dogu (versions dans `.claude/dogu.lock.json`) :

- `CLAUDE.md` à la racine, qui importe ce document ;
- rule `.claude/rules/git-commits.md` : identité POWLAIR, Conventional Commits en français, aucune mention d'IA ;
- skills projet : `verifier` (lance `pnpm check` et rapporte le vrai code retour), `sync-docs` (remet la doc en phase), `revue` (revue d'un changement avant PR), `docker-compose` (PostgreSQL de la brique 1) ;
- hooks : formatage Biome après chaque édition, garde contre la lecture de secrets ;
- permissions : lecture `gh` et `git`, scripts `pnpm`, `.env` interdits en lecture, `push --force` interdit.

Skills mattpocock installés au niveau utilisateur, pour la suite : `to-spec` et les tickets par brique, `domain-modeling` (glossaire, ADR), `codebase-design` (interfaces), `tdd`.

- `setup-matt-pocock-skills` a configuré ces skills pour le dépôt : la configuration vit dans `docs/agents/` (`issue-tracker.md` pour les issues GitHub via `gh` et le compte POWLAIR, `triage-labels.md`, `domain.md` pour `GLOSSARY.md` et `adr/`), et le bloc « Agent skills » de `CLAUDE.md` y renvoie ;
- `to-spec` (une spec par brique ou par ticket commun) et `to-tickets` (découpage en issues) ne se lancent qu'à la main ;
- étiquettes de tri créées sur le dépôt GitHub : `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.

Export des conversations : `pnpm export:conversation` écrit un rapport par session dans `conversations-ia/`.

## Roadmap

| Phase | Nom | Contenu | Critère de fin |
| --- | --- | --- | --- |
| 1 | Socle (fait) | Dépôt public, outillage Claude, squelette `src/` `bench/` `tests/` `adr/`, fiche de cadrage | Dépôt poussé avec `FICHE_DE_CADRAGE.md` (ven. 27 nov. 2026) |
| 2 | POC | Sprint 1 de la fiche : données du cours, disques, interfaces figées, générateur, instance de référence et première approche par brique | `generate` + tests de référence verts, POC bout en bout à la petite échelle (déc.-janv.) |
| 3 | Briques 1 et 2 | Deuxième approche, mesures, ADR | ADR 1 et 2 signés (lun. 8 fév. 2027) |
| 4 | Briques 3 et 4 | Idem, application assemblée et mesurée | ADR 3 et 4, seuil de commandes par heure mesuré (mar. 9 fév. 2027) |
| 5 | Rendu et pitch | Documentation, journal IA, conversations-ia | Dernier commit (lun. 1er mars 2027, 23h59) |

Une phase démarre quand le critère de la précédente est rempli.

## Risques et questions ouvertes

| Risque | Parade |
| --- | --- |
| Blocage entre les deux équipiers | Une brique = un responsable, interfaces figées dès le sprint 1 dans `src/types.ts` |
| Mesures non rejouables | Graine 2026, horloge simulée, mêmes machine et commandes dans le README |
| Référentiel d'adresses et réseau routier du cours absents du dépôt | Les récupérer dans le dépôt du cours avant le POC (spec de Lenny) ; `data/` reste non versionné ; les tests tournent sur un mini référentiel écrit à la main |
| Lecture de la « tournée en cours » ou échelles en disques refusées par l'enseignant | Le modèle de départ et le découpage restent isolés (brique 4, découpage), pour pouvoir changer sans toucher aux autres briques |

Décisions prises :

- TypeScript + Node + PostgreSQL (Docker), voir ADR 0001.
- Dépôt public sous le compte GitHub POWLAIR, `ressource/` inclus à la demande de l'utilisateur.
- Équipe de deux : Lenny JEAN-BAPTISTE prend les briques 1 et 2, Paul CLAVERIE les briques 3 et 4. Tickets communs : données du cours à Lenny ; générateur et découpage des disques à Paul ; interfaces aux deux.
- Dépôt unique à La Bastide (place Stalingrad) ; échelles en disques de 2 km, 6 km et toute la métropole, réduits à la plus grande composante fortement connexe.
- Seuil mesuré par simulation à horloge simulée et dichotomie, à 1 % de refus.
- Temps en secondes depuis minuit du jour simulé ; ADR dans `adr/` seulement.
- Composante fortement connexe sur les tronçons vélo, aux trois échelles : aucun carrefour des données n'est injoignable, `Infinity` n'apparaît que dans l'instance de référence de la brique 3.
- Identifiants : commandes et coursiers en entiers séquentiels du générateur ; carrefours en entiers denses de 0 à V − 1, réindexés au chargement, avec la correspondance vers l'identifiant d'origine ; adresses sous l'identifiant d'origine du cours (chaîne). Égalités départagées par comparaison numérique.
- Générateur : volumes selon une loi triangulaire (2, mode 3, 40) arrondie, 15 L de moyenne, la commande de 250 L injectée hors de cette loi ; journée de 8 h à 20 h, 80 % des commandes réparties sur les 11 heures hors heure de pointe en effectifs fixes à une unité près, arrivées uniformes à la seconde ; saisie « numéro voie, commune », sans abréviation ; 1 % d'adresses inexistantes, moitié de chaque sorte, au moins une de chaque ; un exemplaire de chacun des trois autres cas limites ; caisses tirées à graine selon l'indice du coursier.
- Temps de trajet : le réseau du cours n'a pas de champ temps, le repli à 15 km/h s'applique à tous les tronçons. À l'intérieur de la brique 3, `max(1, arrondi(mètres ÷ (15 km/h) × 1000))` millisecondes entières par tronçon, calculées une fois au chargement ; un trajet est une somme d'entiers, « exact » veut dire une égalité d'entiers en millisecondes (test de référence et banc) ; vmax reste à environ 15 km/h et le banc le journalise. Le point d'entrée rend des secondes entières (arrondi du total) à la brique 4 et à la simulation ; tout le reste reste en secondes depuis minuit. Remplace la règle en secondes par tronçon, qui affaiblissait A* (un tronçon de 6 m arrondi à 1 s roule à environ 22 km/h).
- Données du cours : https://github.com/Alexandre-stoppini/Algo-Comparative-EFREI-2026-2027, `data/referentiel/` ; BAN sous Licence Ouverte 2.0, réseau OpenStreetMap sous ODbL 1.0 (lus dans `LICENCE_BAN.txt` et `graphe/LICENCE_OSM.txt`) ; attribution dans le README ; `data/` reste non versionné.
- Distance : une seule fonction pour tout le projet, la projection équirectangulaire locale centrée sur le dépôt, en mètres (disques, carrefour le plus proche, tranches de distance, heuristique d'A*).
- Dépôt : carrefour d'identifiant d'origine 21875 (44.840753, -0.559523), le plus proche du centroïde des 27 adresses BAN « Place de Stalingrad, Bordeaux » (44.840488, -0.559678), parmi ceux de la plus grande composante fortement connexe de la grande échelle (45 590 carrefours).
- Découpage : un carrefour est dans le disque par sa propre position ; un tronçon est gardé si ses deux bouts y sont et s'il est ouvert au vélo cargo ; puis plus grande composante fortement connexe ; une adresse est gardée si elle est dans le disque et si son carrefour le plus proche (calculé par le découpage parmi tous les carrefours du disque, écrit dans le fichier des adresses) est dans la composante. Carrefours réindexés par identifiant d'origine croissant. Point d'entrée testé : construire une échelle à partir d'un référentiel, d'un réseau et d'une graine, sur un mini référentiel et un mini réseau écrits à la main.
- Générateur, précisions : caisses équiprobables ; heures hors pointe en effectifs fixes à une unité près, le reste aux premières heures ; numéro trop grand = dernier numéro de la rue + tirage entre 10 et 200 ; voie inexistante prise dans une autre commune, à plus de 2 de Levenshtein de toutes les voies de la commune, sans faute ; cas limites comptés dans les 600, 3 000 et 9 000 ; commande trop grosse de 250 L.
- Brique 3, précisions : vmax calculé sur les temps arrondis avec la fonction de distance du projet, admissibilité vérifiée par un test ; requête servie par le cache = 0 nœud fixé, coût du cache reporté à part ; piège de la piste rapide seulement dans l'instance de référence.
- Brique 3, taille : 45 590 carrefours à la grande échelle après réduction (46 565 avant) ; matrice ≈ 2,08 milliards de cases, 15,5 Go, toujours hors mémoire.
- Brique 4, chargement : il se calcule au retour d'un coursier, pour préparer son départ suivant (son p95 aussi).
- Brique 4, départ : la règle appartient à la brique 4 (heure de départ prévue = la plus tôt entre (b) et (c), signalement de (a)), la simulation l'appelle et planifie l'événement ; à confirmer par Lenny. Recuit : nombre d'itérations fixe, calibré une fois (environ 40 ms à 10 arrêts) puis écrit dans la fiche.
- Simulation : à l'arrivée, seule la nouvelle commande est tentée ; au retour d'un coursier, toute la file est retentée dans l'ordre des heures limites. La simulation continue après 20 h jusqu'à la dernière livraison ou le dernier refus.
- Seuil : le 1 % porte sur les commandes passées pendant l'heure la plus chargée ; un refus se constate à chaque événement ; « trop loin » quand trajet dépôt → adresse + 5 min de chargement + 3 min de remise dépasse 2 h, jugé à l'arrivée ; flux réduit par un tirage u à graine (jeux emboîtés) ; « au-delà du flux nominal » si 1 × tient ; deuxième dichotomie sur un entier entre 40 et 300 coursiers.
- Brique 3 : un seul point d'entrée testé (temps de trajet et nœuds fixés, cache du dépôt compris) ; requêtes du critère entre carrefours à moins de 3 km, jeu uniforme en pire cas ; 500 requêtes pour les variantes au-delà de 100 ms ; matrice « hors mémoire » à la grande échelle.
- Brique 4 : départ au plus tôt = le plus tard entre maintenant et le retour du coursier, plus 5 min de chargement ; (a) quand une commande proposée ne rentre pas ; (c) à partir de la première commande insérée ; deux points d'entrée testés (tournée, chargement), temps de trajet injectés sous forme d'une table.
- Brique 4, chargement : une commande est urgente si, chargée au prochain départ possible d'un autre coursier (retour prévu le plus tôt + 5 min), elle arriverait après son heure limite, même seule. Le chargement choisit au retour d'un coursier en régime saturé (volume de la file au-delà de la place restante) : commandes déjà insérées gardées d'office, urgentes d'office, le reste au montant, puis l'approche de tournée ordonne le lot. Si le lot rate une heure limite : retrait des non-urgentes par montant croissant, puis de l'urgente à l'heure limite la plus tardive (départage par identifiant) ; les retirées retournent en file.
- Brique 4, tournée : coursier choisi par l'insertion au meilleur endroit sur les 5 proposés (durée ajoutée la plus faible, départage par identifiant), puis l'approche réordonne la seule tournée retenue. Prédiction Held-Karp réécrite avant toute mesure : il sort des 50 ms vers 14 à 15 arrêts sur ce seul coursier (au lieu de 12 à 13 sur les 5). Limite pour l'ADR 4 : pas de rattrapage par réordonnancement d'une commande refusée par l'insertion.
- Brique 4, banc : tournées au départ dans la simulation moyenne au flux nominal, et tournées synthétiques de 5 à 15 arrêts pour la courbe ; chargements en régime saturé dans la simulation grande au flux nominal.
- Générateur : `data/<échelle>/` contient le découpage du disque, les objets générés et un `manifest.json` (graine, échelle, version, sha1 de chaque fichier sauf lui-même), que compare le critère des empreintes. Caisse par (graine, indice du coursier) et tirage u par (graine, identifiant de la commande) en fonctions partagées.
- Simulation : rattachement calculé une fois avant la journée, avec la brique 1 retenue ; une commande rattachée à tort est livrée à l'adresse rattachée et comptée à part ; le p95 de la brique 1 reste dans son propre banc. Test : une petite journée déterministe (2 coursiers, 8 commandes, table de temps à la main, configuration la plus simple).
- Instances de référence des briques 3 et 4 : nombres fixés par le premier ticket de chaque brique, sorties attendues calculées à la main et justifiées dans un commentaire du test.
- Brique 1 (validé par Lenny) : score = somme des distances de la voie et de la commune, chacune ≤ 2, égalité au meilleur score → non rattachée ; numéro identique = numéro et suffixe (bis, ter) identiques, hypothèse à revoir avec les données ; une dixième saisie abrégée dans l'instance de référence ; un seul point d'entrée testé, la recherche, asynchrone pour les trois approches, index hors du p95, résultat portant ses compteurs.
- Brique 2 (validé par Lenny) : deux points d'entrée testés, la file et la sélection des K coursiers, par la même instance de référence.
- Sept specs, chacune sur la brique entière : données du cours (Lenny), disques et générateur (Paul), simulation et seuil (Lenny, avec le test de la petite journée), une par brique.

Questions ouvertes (fiche §7) :

- [x] Où est le dépôt du cours (adresses, réseau) ? Voir les décisions ci-dessus.
- [x] Sous quelle licence sont les données du cours ? Licence Ouverte 2.0 (BAN), ODbL 1.0 (OpenStreetMap).
- [ ] Notre lecture de la « tournée en cours » (la tournée en préparation au dépôt) est-elle acceptée ?
- [ ] Nos échelles en disques autour du dépôt sont-elles acceptées ?

## Références

- `FICHE_DE_CADRAGE.md` (racine) : la référence de l'équipe.
- `ressource/PROMPT_GENERATEUR.md` : prompt du cours pour le générateur ; `ressource/FICHE_DE_CADRAGE.md` : gabarit vierge de la fiche.
