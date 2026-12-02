# Fiche de cadrage - Lenny JEAN-BAPTISTE et Paul CLAVERIE

Algorithmie comparative - M2 Dev Manager Full Stack - EFREI Bordeaux - 2026-2027 - Alexandre STOPPINI

## 1. L'équipe

- Nom de l'équipe : pas de nom d'équipe
- Adresse du dépôt : https://github.com/POWLAIR/rive-droite-express

| Prénom et nom | Brique dont il ou elle est responsable |
| --- | --- |
| Lenny JEAN-BAPTISTE | Briques 1 (Retrouver) et 2 (Ordonner et prioriser) |
| Paul CLAVERIE | Briques 3 (Parcourir un réseau) et 4 (Optimiser sous contrainte) |

En duo, chacun est responsable de deux briques : l'un prend les briques 1 et 2, l'autre les briques 3 et 4.

## 2. Le sujet

- Le sujet choisi : 2
- Le client, en une ligne : Rive Droite Express, start-up de livraison à vélo cargo en moins de deux heures sur la rive droite de Bordeaux (40 vélos, 3 000 commandes par jour, dont 600 entre 18h et 19h).
- Sa question, telle que le cahier des charges la pose : « Peut-on promettre deux heures ? À partir de combien de commandes par heure la promesse ne tient-elle plus ? »
- Ce que notre application vise à lui faire gagner, chiffré : une réponse chiffrée à sa question. Prédiction : à Bordeaux avec 40 vélos, la promesse des deux heures tient jusqu'à 160 à 200 commandes par heure (4 à 5 par vélo et par heure), pas aux 600 du pic ; il faudrait 130 à 150 vélos pour le pic. Nos algorithmes de tournée visent + 5 à 10 % de commandes par vélo et par heure face à l'insertion seule. Les seuils en millisecondes servent l'expérience client (commande confirmée en moins d'une seconde). Les algorithmes jouent sur la promesse par la qualité de leurs tournées et de leurs chargements, pas par leur vitesse.

### Comment on mesure la promesse

- Simulation de la journée (de l'heure de pointe à la petite échelle), avec une horloge simulée indépendante du temps de calcul. Vitesse 15 km/h, remise à la porte 3 min, chargement au dépôt 5 min.
- Calcul de coin de table, caisses pleines :
  - échelle moyenne (disque de 6 km) : chargement 5 min + aller 16 min (4 km) + 7 trajets de 4 min (1 km) + 8 remises de 3 min + retour 16 min ≈ 90 min pour 8 commandes, soit 40 × 8 / 1,5 ≈ 210 commandes par heure ;
  - petite échelle (disque de 2 km) : chargement 5 min + aller 5 min + 7 trajets de 2 min + 8 remises de 3 min + retour 5 min ≈ 53 min pour 8 commandes, soit 10 × 8 / 0,9 ≈ 90 commandes par heure.
- Seuil : le débit à partir duquel plus de 1 % des commandes de l'heure la plus chargée sont refusées. Une commande est refusée au moment où même un départ immédiat, seule dans la caisse, ne tient plus son heure limite. On le cherche par dichotomie entre 0,1 × et 1 × le flux nominal, à ± 5 % près : le flux de toute la journée, profil du pic compris, aux échelles moyenne et grande ; le flux de l'heure de pointe à la petite échelle.
- Comptés à part, hors du 1 % :
  - « adresse non rattachée » : environ 1,25 % des commandes au plus, plus les adresses inexistantes du générateur ;
  - « trop loin » : même un départ immédiat ne tient pas l'heure limite.
- Refus journalisés par tranche de distance au dépôt : 0-3, 3-6, 6-9, 9 km et plus. Rayon atteignable en 2 h : environ 21 km à vol d'oiseau en théorie (départ immédiat, livrée en premier), environ 9 km en pratique (15 min d'attente au dépôt, 4 arrêts avant).
- Deuxième dichotomie : le nombre de coursiers nécessaire au flux du pic de l'échelle moyenne (600 par heure).
- Le seuil se mesure avec deux configurations de la brique 4 : la plus simple (insertion seule, chargement glouton) et celle que retiendra l'ADR. L'écart en commandes par vélo et par heure est le gain chiffré annoncé au début de ce §2.
- Prédictions :
  - les trois échelles saturent au pic ;
  - seuil à environ 0,15 × le flux nominal à la petite échelle (environ 90 par heure, soit environ 9 par vélo et par heure), 0,3 × à la moyenne (environ 180 à 200 par heure au pic), 0,25 × à la grande (moins de 4 par vélo et par heure, trajets plus longs) ;
  - au-delà du seuil, les refus se concentrent dans la tranche 9 km et plus à la grande échelle ;
  - il faut 130 à 150 vélos pour le pic, contre 120 en extrapolation linéaire, car plus de vélos remplissent moins chaque caisse ;
  - le gain est de + 5 à 10 %, venu de tournées plus courtes. Le chargement ne pèse presque pas, puisqu'il ne joue qu'en régime saturé.

## 3. Les données

- D'où elles viennent : notre générateur, dans `bench/`, écrit avec le prompt de notre sujet (`PROMPT_GENERATEUR.md`) ; sa graine : 2026.
- Si vous partez de données ouvertes : le référentiel des adresses et le réseau routier du dépôt du cours (229 329 adresses ; 46 565 carrefours, 111 288 tronçons orientés dont 110 325 ouverts au vélo cargo) ; licence : inconnue, question ouverte (§7).
- Paramètres du générateur :
  - fautes dans le nom de la voie seulement, jamais dans le numéro : 20 % des adresses avec une faute, 5 % avec deux (lettre oubliée, en trop ou remplacée, accent oublié) ;
  - adresses tirées uniformément parmi celles du référentiel dans le disque de l'échelle : les commandes viennent d'où les gens habitent ;
  - volumes de 2 à 40 L entiers (environ 15 L en moyenne) ;
  - montants de 8 à 120 € entiers, tirés uniformément et indépendamment du volume ;
  - caisses de 100, 150 ou 200 L ;
  - un dépôt unique à La Bastide, au carrefour du réseau le plus proche de la place Stalingrad. C'est le point de départ de tous les coursiers et le centre des disques ;
  - profil horaire : 20 % des commandes de la journée à l'heure de pointe pour les échelles moyenne et grande. La petite échelle est l'heure de pointe elle-même.
- Cas limites produits dès la petite échelle :
  - une adresse inexistante, de deux sortes : un numéro au-delà du dernier de la rue (« 250 rue X » quand la rue s'arrête au 120), et une voie qui n'existe pas dans la commune ;
  - deux commandes à la même adresse dans la même minute ;
  - une commande plus volumineuse que toutes les caisses (plus de 200 L) ;
  - deux commandes à la même heure limite.

Chaque échelle est un disque centré sur le dépôt, découpé dans le référentiel et le réseau du cours. On ne garde que la plus grande composante connexe du sous-réseau, et seulement les adresses dont le carrefour le plus proche est dans cette composante.

| Échelle | Ce qu'elle représente | Les volumes (ceux du cahier des charges) |
| --- | --- | --- |
| Petite | une heure de pointe sur un quartier : disque de 2 km autour du dépôt | 600 commandes en une heure, 10 coursiers ; adresses et carrefours du disque : à confirmer après le premier découpage |
| Moyenne | une journée sur Bordeaux : disque de 6 km autour du dépôt | 3 000 commandes, dont 600 à l'heure de pointe, 40 coursiers ; adresses et carrefours du disque : à confirmer après le premier découpage |
| Grande | une journée de soldes sur la métropole : tout le référentiel | 9 000 commandes, dont 1 800 à l'heure de pointe, 120 coursiers ; 229 329 adresses, 46 565 carrefours |

## 4. Les quatre briques

### Brique 1 - Retrouver : rattacher l'adresse

| | |
| --- | --- |
| Le besoin du client, en une phrase | Retrouver dans le référentiel du cours l'adresse que le client a tapée, fautes comprises, ou dire qu'elle n'existe pas. |
| Le critère d'acceptation (le seuil chiffré) | p95 < 50 ms par recherche ; au moins 95 % des adresses à 2 fautes ou moins retrouvées ; aucune adresse inexistante rattachée à tort. Règle de rattachement : normalisation (minuscules, accents retirés, abréviations développées comme av → avenue et bd → boulevard, espaces compactés) ; découpe en numéro / voie / commune ; l'adresse est rattachée si la voie complète (type compris) et la commune sont à une distance de Levenshtein ≤ 2, si le numéro est identique et si un seul candidat a le meilleur score. Sinon : « adresse non rattachée ». |
| La taille du problème aux trois échelles | petite : adresses du disque de 2 km (à confirmer), 600 recherches ; moyenne : adresses du disque de 6 km (à confirmer), 3 000 recherches ; grande : 229 329 adresses, environ 10 000 couples (voie, commune) distincts (à confirmer), 9 000 recherches |
| Approche A | Force brute + Levenshtein sur toutes les adresses, O(N × L²) par recherche. Version optimisée : deux lignes au lieu de la matrice, et arrêt dès que la distance dépasse 2. |
| Approche B | Index de trigrammes en mémoire sur les couples (voie, commune) distincts. Les trigrammes sont tirés de la voie sans son type ni ses mots vides, plus la commune. Mots retirés : rue, avenue, boulevard, cours, chemin, allée, impasse, place, quai, route, square, passage, résidence, cité, rond-point, esplanade, promenade, sentier, voie, parvis ; de, du, des, la, le, les, l', d'. « Saint » est gardé : il départage. On garde les 50 candidats qui partagent le plus de trigrammes avec la saisie, puis on applique la règle de rattachement. Le numéro se vérifie dans une Map (voie, commune) → numéros. |
| Une troisième approche, si vous en mesurez une | pg_trgm sous PostgreSQL (Docker) : index GiST (gist_trgm_ops) sur la même colonne normalisée que l'approche B, requête `ORDER BY champ <-> $1 LIMIT 50`, puis la même règle de rattachement en TypeScript. Le plan est vérifié par EXPLAIN ANALYZE avec le premier ticket de la brique. Si GiST ne sert pas l'ORDER BY, on passe au filtre `%` sous GIN, avec un seuil de similarité fixé avant la mesure. |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | Force brute à environ 8 µs par comparaison (repère du cours) : environ 40 ms à la petite échelle (5 000 adresses environ), environ 1,8 s à la grande. Optimisée, à 1 ou 2 µs par comparaison : 230 à 460 ms à la grande. Son coût croît avec N : elle tient la petite échelle de justesse et échoue à la moyenne et à la grande. Trigrammes : les listes les plus longues (« sai », « ain », « int » des voies Saint-…, « che ») font moins de 10 % des voies. Une recherche parcourt moins de 5 000 entrées (moins de 0,5 ms) et compare 50 candidats au p95, contre 229 329 pour la force brute : environ 1 ms au p95, gagnante dès la moyenne échelle. pg_trgm : 3 à 5 ms au p95 (aller-retour et planificateur), il tient le seuil mais reste derrière les trigrammes en mémoire. Rappel plus faible sur les voies de moins de 6 lettres pour les deux index, parce qu'une faute y casse une grande part des trigrammes. Effet sur le flux : environ 1,25 % de commandes non rattachées au plus (25 % d'adresses avec faute × 5 % de rappel manqué). Le banc journalise la longueur des listes parcourues et le nombre de candidats par recherche. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | 15 adresses tirées du référentiel : le 12 et le 21 d'une même rue, une même voie dans deux communes, un « 12 rue X » et un « 12 cours X ». Chaque saisie porte la commune. 9 saisies et leurs sorties attendues : (1) une adresse exacte → son identifiant ; (2) une lettre oubliée → la même adresse ; (3) un accent oublié, commune A → l'adresse de la commune A, pas celle de la commune B ; (4) « 21 » avec une faute dans la voie → le 21, pas le 12 ; (5) « 250 » sur une rue qui s'arrête avant → inexistante ; (6) une voie inexistante → inexistante ; (7) « 12 rue X » → le 12 rue X ; (8) « 12 cours X » → le 12 cours X ; (9) « 12 rue Xx » → le 12 rue X, pas le 12 cours X. |
| Le ou la responsable | Lenny JEAN-BAPTISTE |

### Brique 2 - Ordonner et prioriser : attribuer la commande

| | |
| --- | --- |
| Le besoin du client, en une phrase | Servir d'abord la commande dont l'heure limite est la plus proche, et proposer les cinq coursiers qui seront de retour au dépôt le plus tôt. |
| Le critère d'acceptation (le seuil chiffré) | p95 < 5 ms par commande entrante (mise en file + top 5), mesuré hors temps de trajet. Égalités départagées de façon déterministe : par heure limite puis identifiant pour les commandes, par heure de retour puis identifiant pour les coursiers. |
| La taille du problème aux trois échelles | petite : 600 commandes, 10 coursiers ; moyenne : 3 000 commandes, 40 coursiers ; grande : 9 000 commandes, 120 coursiers. La file contient les commandes en attente au pic : moins de 20 sous le seuil, jusqu'à des milliers au-delà (grande échelle). |
| Approche A | Ordonner : tas binaire, O(log n) par opération. Top 5 : tas de taille K, O(C log K). |
| Approche B | Ordonner : file à seaux par quart d'heure (8 seaux sur 2 h), insertion en O(1). Top 5 : quickselect, O(C) en moyenne. |
| Une troisième approche, si vous en mesurez une | Référence : tri complet de la file à chaque arrivée. |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | L'heure limite vaut toujours passage + 2 h. Sans remise en file, l'ordre d'arrivée est donc déjà l'ordre des heures limites, et l'écart entre les approches est nul. Une commande retourne en file quand la brique 4 refuse son insertion chez les 5 coursiers proposés. Elle garde son heure limite et est retentée au prochain retour d'un coursier au dépôt. Sa fréquence sort de la simulation et elle est journalisée : moins de 5 % sous le seuil, croissance rapide au-delà. Sous le seuil (file de moins de 20 commandes), le tas et les seaux sont indiscernables (moins d'1 µs). Au-delà, les seaux gagnent d'un facteur 2 à 3, mais les deux restent sous 10 µs. Top 5 sur 120 coursiers au plus : aucune différence mesurable. La brique 2 ne fait aucun appel à la brique 3 : l'heure de retour d'un coursier est connue dès que sa tournée est planifiée. Le choix se fera sur la simplicité et le traitement correct des égalités, pas sur la vitesse. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | 8 commandes et 4 coursiers. (a) Deux commandes à la même heure limite → sortie attendue : départagées par l'identifiant. (b) Une commande remise en file, dont l'heure limite est plus ancienne que celle des arrivées récentes → elle doit passer devant elles. C'est le cas qui casse une file FIFO et justifie le tas ou les seaux. (c) Deux coursiers au dépôt, à égalité (heure de retour = maintenant) → départagés par l'identifiant. (d) 4 coursiers seulement pour un top 5 → la sortie attendue en contient 4, sans erreur. L'ordre de service complet et le top des coursiers attendus sont écrits avec l'instance, dans `tests/`. |
| Le ou la responsable | Lenny JEAN-BAPTISTE |

### Brique 3 - Parcourir un réseau : calculer un temps de trajet

| | |
| --- | --- |
| Le besoin du client, en une phrase | Donner, à la demande, le temps à vélo cargo entre deux points du réseau routier du cours. |
| Le critère d'acceptation (le seuil chiffré) | p95 ≤ 8 ms par appel, déduit du budget d'une commande : (1 s − 50 ms pour la brique 1 − 5 ms pour la brique 2 − 50 ms pour la brique 4) / environ 100 appels par commande. Temps rendu exact (égal au temps minimal). Un point injoignable renvoie `Infinity` ; le banc écrit « injoignable » dans ses résultats, car `JSON.stringify(Infinity)` donne `null`. |
| La taille du problème aux trois échelles | petite : carrefours du disque de 2 km (à confirmer) ; moyenne : carrefours du disque de 6 km (à confirmer) ; grande : 46 565 carrefours, 111 288 tronçons orientés. À chaque commande, environ 100 appels : 2k appels (vers les k ≤ 10 arrêts d'une tournée, et retour) sur 5 coursiers, pour des trajets entre arrêts d'environ 1 km à l'échelle moyenne et de 1 à 3 km à la grande. Les temps dépôt ↔ tout point se calculent une seule fois au démarrage (un Dijkstra complet sur le graphe, un autre sur le graphe inversé) et se gardent en cache. |
| Approche A | Représentation du réseau : matrice d'adjacence, O(V²) en mémoire, contre listes d'adjacence, contre tableaux compacts (CSR). |
| Approche B | Algorithme : Dijkstra simple, O(V²) ; Dijkstra avec tas, O((V+E) log V) ; A* guidé par la distance à vol d'oiseau divisée par la vitesse maximale. Cette vitesse est le maximum de longueur / temps sur toutes les arêtes vélo du réseau, ce qui garantit qu'A* ne surestime jamais. Tous les algorithmes s'arrêtent dès que la cible est fixée. |
| Une troisième approche, si vous en mesurez une | Les deux axes comptent déjà trois variantes chacun. |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | La matrice ne tient pas en mémoire à la grande échelle : 46 565² ≈ 2,17 milliards de cases, soit 16,2 Go. Densité d'environ 80 carrefours par km² en moyenne, 200 à 300 dans Bordeaux : un trajet de 1 km couvre un disque d'environ 3 km², soit 250 à 1 000 nœuds fixés (environ 1 % du graphe). Dijkstra simple : chaque étape parcourt tous les nœuds, l'arrêt anticipé gagne peu, 0,2 à 2 s par requête à la grande échelle, donc échec. Dijkstra avec tas : 0,1 à 0,3 ms par requête, environ 15 ms sur tout le graphe pour le cache. A* fixe environ trois fois moins de nœuds que Dijkstra avec tas. Les tableaux compacts battent les listes d'adjacence d'un facteur 2 (meilleur usage du cache). Piège connu : un trajet qui traverse la Garonne loin d'un pont, où A* fixe presque autant de nœuds que Dijkstra. Mesure : p95 sur 10 000 requêtes, plus le nombre de nœuds fixés (déterministe). Si toutes les variantes passent les 8 ms, l'ADR tranche dans l'ordre : (1) sur le temps du cache au démarrage (plusieurs secondes pour Dijkstra simple, environ 15 ms avec tas) ; (2) sur la mémoire (matrice impossible ; tableaux compacts contre listes) ; (3) sur la simplicité du code. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | Un graphe d'environ 12 nœuds. Un pont avec une piste rapide : avec la vitesse moyenne à la place de la vitesse maximale, A* rendrait le chemin le plus long. Un sens unique. Un nœud injoignable, qui doit renvoyer `Infinity`. Une rivière franchissable loin du trajet direct. Un tableau de requêtes (départ, arrivée) donne le temps attendu pour chacune. Le test vérifie le temps minimal rendu par les trois algorithmes, et que A* fixe au plus autant de nœuds que Dijkstra. Les nœuds fixés sur la requête de la rivière sont relevés par le banc, pas figés dans un test. |
| Le ou la responsable | Paul CLAVERIE |

### Brique 4 - Optimiser sous contrainte : insérer et charger

| | |
| --- | --- |
| Le besoin du client, en une phrase | Insérer la nouvelle commande dans la prochaine tournée d'un coursier sans faire rater d'heure limite, puis, au départ, choisir quoi charger quand la caisse ne peut pas tout prendre. Modèle : un dépôt unique ; une tournée = dépôt → livraisons → dépôt. Le coursier part à la première de trois conditions : (a) sa caisse ne peut plus prendre la commande suivante ; (b) attendre davantage ferait rater l'heure limite d'une commande déjà chargée ; (c) 15 minutes se sont écoulées depuis sa première commande chargée. Écart au CDC, assumé : la « tournée en cours » est pour nous la tournée en préparation au dépôt, car un colis ne peut pas rejoindre un coursier déjà parti. |
| Le critère d'acceptation (le seuil chiffré) | Tournée : toutes les heures limites tenues, comme contrainte dure. Durée totale (du départ du dépôt au retour) au plus 5 % au-dessus de l'optimum de Held-Karp en moyenne, pire cas reporté. p95 < 50 ms par commande, hors temps de trajet. Chargement : les commandes urgentes (celles qui ne tiendraient pas un départ de plus) sont chargées d'office, départagées par heure limite puis par identifiant. Le reste se départage au montant, à au moins 95 % du montant optimal en moyenne, pire cas reporté. p95 < 50 ms, calculé au départ du coursier, hors du chemin d'une commande. Une urgente qui ne rentre pas reste en file, et devient refusée quand sa livraison à temps devient impossible. Une commande plus grosse que toutes les caisses est refusée d'office. |
| La taille du problème aux trois échelles | La même aux trois échelles : elle dépend du régime plus que de l'échelle. Tournées : 5 à 10 arrêts, soit 2 à 5 commandes en régime normal et 8 à 10 en régime saturé ; la courbe se trace de 5 à 15 arrêts, avec des caisses agrandies pour l'occasion. Chargement : environ 10 candidats en régime normal, plusieurs centaines en régime saturé à la grande échelle ; caisses de 100 à 200 L, volumes de 2 à 40 L. |
| Approche A | Tournée : insertion au meilleur endroit, en O(n), testée sur les 5 coursiers proposés. Puis 2-opt : à cause des sens uniques, chaque mouvement recalcule le segment inversé et les heures limites, en O(n), soit O(n³) par passe. Chargement : glouton par ratio montant / volume, O(n log n). |
| Approche B | Tournée : recuit simulé, sur la tournée du coursier retenu seulement. Budget de 40 ms ; température de départ égale au coût moyen d'un mouvement dégradant, mesuré sur 100 mouvements au hasard ; refroidissement géométrique de 0,995 ; graine 2026. Chargement : programmation dynamique, O(n × capacité en litres), exacte avec des litres entiers. |
| Une troisième approche, si vous en mesurez une | Tournée : Held-Karp, O(n² × 2ⁿ). Il reste exact avec des heures limites, puisque sans heure d'ouverture au plus tôt, arriver plus tôt sur un arrêt n'est jamais pire. C'est la référence de qualité et un candidat pour la production. Chargement : backtracking, référence exacte jusqu'à 25 candidats ; au-delà, il est noté « hors budget » et la programmation dynamique sert de référence (vérifiée contre le backtracking jusqu'à 25). |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | Held-Karp, à environ 10 ns par transition : n = 10 → 100 000 transitions, environ 1 ms ; n = 12 → environ 6 ms ; n = 13 → environ 14 ms. Sur les 5 coursiers testés, il sort des 50 ms vers 12 à 13 arrêts. Avec nos caisses (environ 10 commandes) il tient : l'ADR peut le retenir en production, sauf si la mesure montre des tournées plus longues. Insertion + 2-opt reste à 5 % de l'optimum au plus, pour environ 1 000 opérations avec n ≤ 10. Le recuit n'apporte rien sur des tournées de 10 arrêts au plus, pour bien plus de temps. Chargement : le sac à dos ne choisit qu'en régime saturé, quand un coursier revient au dépôt devant une file plus grosse que sa caisse. La programmation dynamique reste sous 1 ms jusqu'à 1 000 candidats (1 000 × 200 L = 200 000 cases). Le backtracking sort du budget vers 25 à 30 candidats. Le glouton reste au-dessus de 95 % en moyenne, mais se fait piéger sur des cas précis. Chaque approche se compare par son écart à l'optimum et par son temps mesuré, face au même budget de 50 ms. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | Une tournée de 4 arrêts où l'insertion en fin de tournée fait rater une heure limite. Un sens unique dans la tournée, tel qu'inverser le segment (2-opt) fait rater une heure limite. Une caisse de 10 L avec 3 commandes (6 L / 60 €, 5 L / 45 €, 5 L / 45 €) : le glouton prend 60 €, l'optimum est 90 €. Cette instance montre le piège du glouton et n'est pas soumise au critère des 95 %. Une commande plus grosse que la caisse : refusée d'office. |
| Le ou la responsable | Paul CLAVERIE |

## 5. Le premier sprint, jusqu'au 2 décembre

Un ticket est fini quand son test passe, que son responsable l'explique sans l'IA et que le journal IA est à jour.

| Ticket | Brique | Qui | Fini quand |
| --- | --- | --- | --- |
| Récupérer adresses et réseau routier du dépôt du cours | commun | Lenny | fichiers lisibles depuis `bench/` |
| Découper les disques de 2 et 6 km autour du dépôt (plus grande composante connexe) | commun | Paul | nombres d'adresses, de carrefours et de couples (voie, commune) reportés dans la fiche |
| Figer les interfaces partagées (Address, TravelTime ; `Infinity` pour un point injoignable) | commun | les deux | interfaces commitées, relues par les deux |
| Générateur à graine fixe (`generate <graine> <échelle>`) | commun | Paul | deux lancements, mêmes empreintes sha1 ; volumes et cas limites vérifiés sur la petite échelle |
| Instance de référence + test + force brute Levenshtein | 1 | Lenny | test de référence vert |
| Instance de référence + test + file triée simple | 2 | Lenny | test de référence vert |
| Instance de référence + test + Dijkstra simple | 3 | Paul | test de référence vert |
| Instance de référence + test + insertion au meilleur endroit | 4 | Paul | test de référence vert |

Les sprints suivants se planifient dans `BACKLOG.md`, au début de chaque séance.

## 6. L'IA dans l'équipe

- Le ou les outils que l'équipe utilise : Claude Code
- Le fichier de contexte que nous donnons à l'IA et son chemin dans le dépôt : `CLAUDE.md`, à la racine du dépôt (il importe `docs/conception.md`)
- Où nous commitons l'export complet de nos conversations, à chaque séance : `conversations-ia/`
- Une règle que l'équipe s'impose avec l'IA, en plus de celles du cours : rien n'est commité tant que le responsable ne sait pas l'expliquer sans l'IA.

## 7. Nos questions pour le 2 décembre

- Où est le dépôt du cours (adresses, réseau) ? Nous connaissons ses volumes par le support J6, pas son adresse.
- Sous quelle licence sont les données du cours ?
- Notre lecture de la « tournée en cours » (la tournée en préparation au dépôt, puisque tout part d'un dépôt unique) est-elle acceptée ?
- Nos échelles en disques autour du dépôt (2 km, 6 km, toute la métropole) sont-elles acceptées, alors que le cahier des charges ne fait varier que les commandes et les coursiers ?
