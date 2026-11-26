# Briques algorithmiques Rive Droite Express

Rapport d'usage généré depuis le transcript de session `330fe034-a432-40b2-9110-931a7f087c33`.

## Résumé

| | |
| --- | --- |
| Début | 2026-11-26T15:33:06.558Z |
| Fin | 2026-11-26T16:03:17.429Z |
| Durée | 30 min 11 s |
| Modèle(s) | claude-opus-5-5 |
| Version Claude Code | 2.1.332 |
| Messages utilisateur | 16 |
| Appels au modèle | 24 |
| Appels d'outils | 17 |

## Tokens

| Type | Tokens |
| --- | ---: |
| Entrée (hors cache) | 58 |
| Écriture du cache | 149 955 |
| Lecture du cache | 2 972 216 |
| Sortie | 74 879 |
| dont réflexion | 37 138 |
| **Total** | **3 197 108** |

La lecture du cache est comptée à chaque appel : le total dépasse donc largement la taille de la conversation.

## Outils utilisés

| Outil | Appels | Erreurs |
| --- | ---: | ---: |
| `Bash` | 11 | 1 |
| `Read` | 5 | 0 |
| `Write` | 1 | 0 |

## Fichiers écrits ou modifiés

- `FICHE_DE_CADRAGE.md`

## Conversation

### Utilisateur (15:33:06)

<command-name>/clear</command-name>
            <command-message>clear</command-message>
            <command-args></command-args>

### Utilisateur (15:33:39)

<command-name>/model</command-name>
            <command-message>model</command-message>
            <command-args></command-args>

### Utilisateur (15:33:39)

<local-command-stdout>Set model to `Opus 5.5` and saved as your default for new sessions</local-command-stdout>

### Utilisateur (15:33:44)

<command-name>/effort</command-name>
            <command-message>effort</command-message>
            <command-args></command-args>

### Utilisateur (15:33:44)

<local-command-stdout>Set effort level to high (saved as your default for new sessions): Comprehensive implementation with extensive testing and documentation · burns fastest — medium handles most tasks</local-command-stdout>

### Utilisateur (15:34:05)

<command-message>mattpocock-skills:grilling</command-message>
<command-name>/mattpocock-skills:grilling</command-name>
<command-args>Voici nos choix pour la fiche de cadrage (sujet 2, Rive Droite Express). Questionne-nous sur le §4 : prédictions, seuils, instances de référence. Ne propose pas d'autres choix, pousse-nous à justifier les nôtres
# Brouillon fiche de cadrage — Rive Droite Express (sujet 2)

## §2 Sujet
- Gain visé : tenir la promesse des 2 h jusqu'à au moins 600 commandes/heure (le pic actuel, 18h-19h) avec 40 coursiers, et mesurer à partir de combien elle casse. [à valider]

## §3 Données
- Graine : 2026.
- Fautes de frappe : 20 % des adresses avec une faute, 5 % avec deux. [à valider]
- Échelles : petite 600 commandes / 10 coursiers (un quartier), moyenne 3 000 / 40 (Bordeaux), grande 9 000 / 120 (métropole).

## §4 Briques

### Brique 1 — Rattacher l'adresse
- Besoin : retrouver l'adresse tapée, fautes comprises, dans le référentiel, ou dire qu'elle n'existe pas.
- Seuil : p95 < 50 ms par recherche ; au moins 95 % des adresses avec ≤ 2 fautes retrouvées ; aucune adresse inexistante rattachée à tort.
- Taille : le référentiel du quartier / de Bordeaux / de la métropole (environ 5 000 / 100 000 / 300 000 adresses, à confirmer avec le dépôt du cours) ; 600 / 3 000 / 9 000 recherches.
- A : force brute + Levenshtein, O(N × L²) par recherche.
- B : index de trigrammes en mémoire (candidats qui partagent des trigrammes, puis Levenshtein sur ces seuls candidats).
- C : pg_trgm (index GIN sous PostgreSQL).
- Prédiction : la force brute passe à la petite échelle (environ 5 000 × 900 opérations, quelques ms) mais dépasse 50 ms à la grande, car son coût croît avec N. Les trigrammes gagnent dès la moyenne : on ne compare qu'à quelques dizaines de candidats. pg_trgm tient le seuil mais reste derrière les trigrammes en mémoire à cause de l'aller-retour vers la base.
- Instance de référence : 15 adresses, 6 saisies. Une exacte, une lettre oubliée, un accent oublié, un numéro inversé (12 / 21), une adresse inexistante, et le même nom de rue dans deux communes.

### Brique 2 — Attribuer la commande
- Besoin : traiter d'abord la commande dont l'heure limite est la plus proche, et proposer les 5 coursiers disponibles les plus proches.
- Seuil : p95 < 5 ms par commande entrante (mise en file + top 5). [à valider]
- Taille : file de 600 / 3 000 / 9 000 commandes ; 10 / 40 / 120 coursiers.
- Ordonner — A : tas binaire, O(log n). B : file à seaux par quart d'heure (8 seaux sur 2 h), O(1) en insertion. Référence : tri complet à chaque arrivée.
- Top 5 — A : tas de taille K, O(C log K). B : quickselect, O(C) en moyenne.
- Prédiction : les seaux battent le tas à la grande échelle, et l'écart est invisible à la petite. Pour le top 5, aucune différence mesurable avec 120 coursiers au plus : le vrai coût, c'est le calcul des distances (brique 3), pas la sélection.
- Point à trancher : avec une heure limite toujours égale à « passage + 2 h », l'ordre d'arrivée est déjà l'ordre des heures limites (une simple file FIFO suffit). La comparaison ne prend son sens que si des commandes sont remises en file (attribution ratée) ou si les créneaux arrivent.
- Instance de référence : 8 commandes et 4 coursiers. Deux commandes ont la même heure limite (départagées par l'identifiant), une est remise en file, et un coursier est proche à vol d'oiseau mais loin par la route.

### Brique 3 — Calculer un temps de trajet
- Besoin : le temps à vélo entre deux points du réseau routier.
- Seuil : p95 < 10 ms par requête à la grande échelle, parce que les briques 2 et 4 l'appellent des dizaines de fois par commande. [à valider]
- Taille : réseau du quartier / de Bordeaux / de la métropole (de l'ordre de 3 000 / 20 000 / 100 000 nœuds, à confirmer).
- Représentation : matrice (O(V²) en mémoire) contre listes d'adjacence contre tableaux compacts (CSR).
- Algorithmes : Dijkstra simple O(V²), Dijkstra avec tas O((V+E) log V), A* guidé par la distance à vol d'oiseau divisée par la vitesse maximale.
- Prédiction : la matrice ne tient pas en mémoire à la grande échelle (10¹⁰ cases). Dijkstra simple passe à la petite et explose à la grande. A* gagne sur des trajets point à point, parce qu'il n'explore que la zone en direction de la cible. Les tableaux compacts battent les listes d'adjacence d'un facteur constant (meilleur usage du cache).
- Instance de référence : 7 nœuds. Le chemin le plus court à vol d'oiseau est le plus long en temps (le pont), il y a un sens unique et un nœud injoignable.

### Brique 4 — Insérer et charger
- Besoin : insérer la commande dans la tournée d'un coursier sans faire rater d'heure limite, puis choisir quoi charger quand la caisse ne peut pas tout prendre (en maximisant le montant).
- Seuil : insertion p95 < 50 ms avec toutes les heures limites tenues ; chargement à au moins 95 % du montant optimal. [à valider]
- Taille : tournées de 5 à 15 arrêts ; 10 à 30 commandes candidates par coursier ; caisses de 100 à 200 L. [à valider avec le générateur]
- Tournée — A : insertion au meilleur endroit, O(n), puis 2-opt, O(n²) par passe. B : recuit simulé (avec graine).
- Chargement — A : glouton par ratio montant/volume, O(n log n). B : programmation dynamique, O(n × capacité en litres). Référence exacte : backtracking, sur la petite échelle seulement.
- Prédiction : sur des tournées de moins de 15 arrêts, insertion + 2-opt est quasi optimale et le recuit n'apporte rien pour bien plus de temps. La programmation dynamique est exacte et bon marché (30 × 200 = 6 000 cases). Le glouton reste au-dessus de 95 % en moyenne mais se fait piéger sur des cas précis.
- Instance de référence : une tournée de 4 arrêts où l'insertion en fin de tournée fait rater une heure limite. Une caisse de 10 L avec 3 commandes (6 L / 60 €, 5 L / 45 €, 5 L / 45 €) : le glouton prend 60 €, l'optimum est 90 €. Une commande plus grosse que la caisse.

## §5 Sprint 1
Les tickets du BACKLOG.md, plus « figer les interfaces partagées (Address, TravelTime) ».

## §6 IA
- Outil : Claude Code ; fichier de contexte : CLAUDE.md ; exports dans conversations-ia/.
- Notre règle : rien n'est commité tant que le responsable ne sait pas l'expliquer sans l'IA.

## §7 Questions
- Où est le dépôt du cours (adresses, réseau) ?
- La brique 2 peut-elle utiliser la distance à vol d'oiseau tant que la brique 3 n'est pas prête ?</command-args>

### Utilisateur (15:34:05)

Base directory for this skill: /home/paul/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/productivity/grilling

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.

Format a round like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

Word each question so "yes" accepts your recommended answer.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a sub-agent to find it; don't ask the user for anything you could look up yourself. Don't block on it: a running exploration is an unsettled prerequisite, so only the questions downstream of it wait for the sub-agent to report; ask the rest of the frontier now. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.

ARGUMENTS: Voici nos choix pour la fiche de cadrage (sujet 2, Rive Droite Express). Questionne-nous sur le §4 : prédictions, seuils, instances de référence. Ne propose pas d'autres choix, pousse-nous à justifier les nôtres
# Brouillon fiche de cadrage — Rive Droite Express (sujet 2)

## §2 Sujet
- Gain visé : tenir la promesse des 2 h jusqu'à au moins 600 commandes/heure (le pic actuel, 18h-19h) avec 40 coursiers, et mesurer à partir de combien elle casse. [à valider]

## §3 Données
- Graine : 2026.
- Fautes de frappe : 20 % des adresses avec une faute, 5 % avec deux. [à valider]
- Échelles : petite 600 commandes / 10 coursiers (un quartier), moyenne 3 000 / 40 (Bordeaux), grande 9 000 / 120 (métropole).

## §4 Briques

### Brique 1 — Rattacher l'adresse
- Besoin : retrouver l'adresse tapée, fautes comprises, dans le référentiel, ou dire qu'elle n'existe pas.
- Seuil : p95 < 50 ms par recherche ; au moins 95 % des adresses avec ≤ 2 fautes retrouvées ; aucune adresse inexistante rattachée à tort.
- Taille : le référentiel du quartier / de Bordeaux / de la métropole (environ 5 000 / 100 000 / 300 000 adresses, à confirmer avec le dépôt du cours) ; 600 / 3 000 / 9 000 recherches.
- A : force brute + Levenshtein, O(N × L²) par recherche.
- B : index de trigrammes en mémoire (candidats qui partagent des trigrammes, puis Levenshtein sur ces seuls candidats).
- C : pg_trgm (index GIN sous PostgreSQL).
- Prédiction : la force brute passe à la petite échelle (environ 5 000 × 900 opérations, quelques ms) mais dépasse 50 ms à la grande, car son coût croît avec N. Les trigrammes gagnent dès la moyenne : on ne compare qu'à quelques dizaines de candidats. pg_trgm tient le seuil mais reste derrière les trigrammes en mémoire à cause de l'aller-retour vers la base.
- Instance de référence : 15 adresses, 6 saisies. Une exacte, une lettre oubliée, un accent oublié, un numéro inversé (12 / 21), une adresse inexistante, et le même nom de rue dans deux communes.

### Brique 2 — Attribuer la commande
- Besoin : traiter d'abord la commande dont l'heure limite est la plus proche, et proposer les 5 coursiers disponibles les plus proches.
- Seuil : p95 < 5 ms par commande entrante (mise en file + top 5). [à valider]
- Taille : file de 600 / 3 000 / 9 000 commandes ; 10 / 40 / 120 coursiers.
- Ordonner — A : tas binaire, O(log n). B : file à seaux par quart d'heure (8 seaux sur 2 h), O(1) en insertion. Référence : tri complet à chaque arrivée.
- Top 5 — A : tas de taille K, O(C log K). B : quickselect, O(C) en moyenne.
- Prédiction : les seaux battent le tas à la grande échelle, et l'écart est invisible à la petite. Pour le top 5, aucune différence mesurable avec 120 coursiers au plus : le vrai coût, c'est le calcul des distances (brique 3), pas la sélection.
- Point à trancher : avec une heure limite toujours égale à « passage + 2 h », l'ordre d'arrivée est déjà l'ordre des heures limites (une simple file FIFO suffit). La comparaison ne prend son sens que si des commandes sont remises en file (attribution ratée) ou si les créneaux arrivent.
- Instance de référence : 8 commandes et 4 coursiers. Deux commandes ont la même heure limite (départagées par l'identifiant), une est remise en file, et un coursier est proche à vol d'oiseau mais loin par la route.

### Brique 3 — Calculer un temps de trajet
- Besoin : le temps à vélo entre deux points du réseau routier.
- Seuil : p95 < 10 ms par requête à la grande échelle, parce que les briques 2 et 4 l'appellent des dizaines de fois par commande. [à valider]
- Taille : réseau du quartier / de Bordeaux / de la métropole (de l'ordre de 3 000 / 20 000 / 100 000 nœuds, à confirmer).
- Représentation : matrice (O(V²) en mémoire) contre listes d'adjacence contre tableaux compacts (CSR).
- Algorithmes : Dijkstra simple O(V²), Dijkstra avec tas O((V+E) log V), A* guidé par la distance à vol d'oiseau divisée par la vitesse maximale.
- Prédiction : la matrice ne tient pas en mémoire à la grande échelle (10¹⁰ cases). Dijkstra simple passe à la petite et explose à la grande. A* gagne sur des trajets point à point, parce qu'il n'explore que la zone en direction de la cible. Les tableaux compacts battent les listes d'adjacence d'un facteur constant (meilleur usage du cache).
- Instance de référence : 7 nœuds. Le chemin le plus court à vol d'oiseau est le plus long en temps (le pont), il y a un sens unique et un nœud injoignable.

### Brique 4 — Insérer et charger
- Besoin : insérer la commande dans la tournée d'un coursier sans faire rater d'heure limite, puis choisir quoi charger quand la caisse ne peut pas tout prendre (en maximisant le montant).
- Seuil : insertion p95 < 50 ms avec toutes les heures limites tenues ; chargement à au moins 95 % du montant optimal. [à valider]
- Taille : tournées de 5 à 15 arrêts ; 10 à 30 commandes candidates par coursier ; caisses de 100 à 200 L. [à valider avec le générateur]
- Tournée — A : insertion au meilleur endroit, O(n), puis 2-opt, O(n²) par passe. B : recuit simulé (avec graine).
- Chargement — A : glouton par ratio montant/volume, O(n log n). B : programmation dynamique, O(n × capacité en litres). Référence exacte : backtracking, sur la petite échelle seulement.
- Prédiction : sur des tournées de moins de 15 arrêts, insertion + 2-opt est quasi optimale et le recuit n'apporte rien pour bien plus de temps. La programmation dynamique est exacte et bon marché (30 × 200 = 6 000 cases). Le glouton reste au-dessus de 95 % en moyenne mais se fait piéger sur des cas précis.
- Instance de référence : une tournée de 4 arrêts où l'insertion en fin de tournée fait rater une heure limite. Une caisse de 10 L avec 3 commandes (6 L / 60 €, 5 L / 45 €, 5 L / 45 €) : le glouton prend 60 €, l'optimum est 90 €. Une commande plus grosse que la caisse.

## §5 Sprint 1
Les tickets du BACKLOG.md, plus « figer les interfaces partagées (Address, TravelTime) ».

## §6 IA
- Outil : Claude Code ; fichier de contexte : CLAUDE.md ; exports dans conversations-ia/.
- Notre règle : rien n'est commité tant que le responsable ne sait pas l'expliquer sans l'IA.

## §7 Questions
- Où est le dépôt du cours (adresses, réseau) ?
- La brique 2 peut-elle utiliser la distance à vol d'oiseau tant que la brique 3 n'est pas prête ?

- **Bash** : `ls -la ressource/ && ls`

<details><summary>Résultat</summary>

```text
644  EFREI_AlgoComparative_CDC1_SujetLibre.pdf  53.8K
644  EFREI_AlgoComparative_CDC2_RiveDroiteExpress.pdf  42.3K
644  EFREI_AlgoComparative_CDC3_PanierGirondin.pdf  41.5K
644  EFREI_AlgoComparative_CDC4_FestivalDesQuais.pdf  41.7K
644  EFREI_AlgoComparative_CDC5_TremplinAlternance.pdf  41.0K
644  EFREI_AlgoComparative_J6.html  7.9M
644  EFREI_AlgoComparative_Rendu2_Projet_v3.pdf  60.5K
644  FICH… [+470 car.]
```

</details>

- **Read** : `/home/paul/efrei-project/rive-droite-express/ressource/EFREI_AlgoComparative_CDC2_RiveDroiteExpress.pdf`
- **Read** : `/home/paul/efrei-project/rive-droite-express/ressource/FICHE_DE_CADRAGE.md`

<details><summary>Résultat</summary>

```text
PDF file read: /home/paul/efrei-project/rive-droite-express/ressource/EFREI_AlgoComparative_CDC2_RiveDroiteExpress.pdf (42.3KB)
```

</details>

<details><summary>Résultat</summary>

```text
1	# Fiche de cadrage - <nom de l'équipe>
2	
3	Algorithmie comparative - M2 Dev Manager Full Stack - EFREI Bordeaux - 2026-2027 - Alexandre STOPPINI
4	
5	Copiez ce fichier à la racine du dépôt de votre équipe sous le nom `FICHE_DE_CADRAGE.md` puis remplissez-le ensemble. Il se pousse au plus tard le vendredi 27 novembre 2026 au soir. Un exemple rempli est dans `FICHE_DE_CADRAGE_exemple.md`.
6	
7	Le… [+5573 car.]
```

</details>

- **Read** : `/home/paul/efrei-project/rive-droite-express/ressource/PROMPT_GENERATEUR.md`

<details><summary>Résultat</summary>

```text
1	# Prompt : faire écrire le générateur de données de votre projet
2	
3	Algorithmie comparative - M2 Dev Manager Full Stack - EFREI Bordeaux - 2026-2027 - Alexandre STOPPINI
4	
5	Chaque équipe écrit son générateur de données, quel que soit son sujet. Vous pouvez le faire écrire par une IA avec ce prompt. Il contient un bloc commun et un bloc par sujet : c'est le bloc de votre sujet qui dit à l'IA … [+10829 car.]
```

</details>

- **Bash** : `cd /home/paul/efrei-project/rive-droite-express/ressource && grep -oE 'https?://[^"'"'"' <>)]+' EFREI_AlgoComparative_J6.html | sort -u | head -40; grep -oiE '.{80}(adresses|réseau routier|noeuds|nœuds|arêtes).{80}' EFREI_AlgoComparative_J6.html | head -20`

<details><summary>Résultat</summary>

```text
http://www.w3.org/1999/xlink`,Ql=Symbol(`_vei`
http://www.w3.org/2000/svg
http://www.w3.org/2000/svg`,OY=800,kY=null;function
http://www.w3.org/2000/svg`,`defs`
http://www.w3.org/2000/svg`,`g`
http://www.w3.org/2000/svg`,`marker`
http://www.w3.org/2000/svg`,`path`
http://www.w3.org/2000/svg`,e
http://www.w3.org/2000/svg`,kl=`http://www.w3.org/1998/Math/MathML`,Al=typeof
https://api.example-trackin… [+1882 car.]
```

</details>

- **Bash** : `grep -oE '.{0,120}(229 329|LN=\{|sommets|intersections|carrefours|tron[cç]ons).{0,160}' EFREI_AlgoComparative_J6.html | head -20`

<details><summary>Résultat</summary>

```text
ugrep: error: error at position 148
c3\xa7)ons)(?:[^\n\x80-\xbf][\x80-\xbf]*){0,160}
                   exceeds complexity limits___/
```

</details>

- **Bash** : `for p in '229 329' 'LN=' 'sommets' 'carrefours' 'noeuds' 'nœuds'; do echo "== $p"; grep -oE ".{0,100}$p.{0,140}" EFREI_AlgoComparative_J6.html | head -4; done`

<details><summary>Résultat</summary>

```text
== 229 329
ugrep: error: error at position 85
\xbf][\x80-\xbf]*){0,140}
                         \___exceeds complexity limits

== LN=
ugrep: error: error at position 81
][\x80-\xbf]*){0,140}
                     \___exceeds complexity limits

== sommets
ugrep: error: error at position 85
\xbf][\x80-\xbf]*){0,140}
                         \___exceeds complexity limits

== carrefours
ugrep: erro… [+361 car.]
```

</details>

### Claude (15:34:35)

Je cherche dans le support du cours (J6) les tailles réelles du référentiel et du réseau, pour confronter vos chiffres.

- **Bash** : `python3 -I -c ' import re,sys t=open("EFREI_AlgoComparative_J6.html",encoding="utf-8",errors="ignore").read() for p in ["229 329","LN=","sommets","carrefours","nœuds","noeuds","arêtes","ms par saisie"]:     print("==",p)     for m in list(re.finditer(re.escape(p),t))[:4]:         print("  ",t[max(0,… [+48 car.]`

<details><summary>Résultat</summary>

```text
== 229 329
   ode:0,erreur:!1,conforme:!0,duree_s:46.95,pourquoi:`Fiche 8, sous-objectif 3 : quelques secondes par saisie, contre les 229 329 adresses de la métropole.`,question:null},{n:4,scene:`3`,sens:`faire`,titre:`Le coût d'une requête : les deux index`,commande:`npm run bench -- --sujet adresse
   embre : 6 412 colis, départ 0h30, fin 10h10\r [nuit] préparation hors batch (0,3 s) : le jeu, l… [+4345 car.]
```

</details>

### Claude (15:36:30)

Voici le premier tour, sur le §4. Avant de rédiger, j'ai vérifié trois sources dans `ressource/` : le CDC2, `PROMPT_GENERATEUR.md` et le support J6. Ce dernier contient les chiffres réels du dépôt du cours, et plusieurs ne collent pas avec votre brouillon :

- **Référentiel :** 229 329 adresses pour la métropole, et non 300 000.
- **Réseau :** 46 565 carrefours et 111 288 tronçons orientés (110 325 ouverts au vélo cargo), et non 100 000 nœuds. Le pont de Pierre ne compte que 2 arêtes, réservées aux vélos.
- **Matrice de la métropole :** 2,17 milliards de cases, soit 16,2 Go. Votre brouillon annonce 10¹⁰.
- **Force brute du « legacy » :** 30 saisies en 56,9 s contre 229 329 adresses, donc environ 1,9 s par saisie, soit environ 8 µs par comparaison.

Je garde pour plus tard les questions de la brique 4 qui dépendent du modèle de livraison (Q13).

---

❓ **Q1 - Ce qui change d'une échelle à l'autre (briques 1 et 3)** : le CDC ne fait varier que les commandes et les coursiers (« seul le volume change d'une échelle à l'autre »). Le référentiel et le réseau sont donnés. Vos sous-ensembles quartier / Bordeaux / métropole sont donc un choix à vous. C'est défendable, puisque la petite échelle est « un quartier ». Mais comment découpez-vous un quartier ? Par commune, par emprise, par rayon autour d'un dépôt ? Et le découpage garde-t-il un réseau connexe ?

➡️ Oui, on garde les sous-ensembles. La fiche dit comment on les découpe et remplace les chiffres de la grande échelle par 229 329 adresses et 46 565 carrefours.

---

❓ **Q2 - B1 : la force brute à la petite échelle « en quelques ms »** : 5 000 × 900 = 4,5 M opérations. Combien de nanosecondes comptez-vous par cellule de Levenshtein en TypeScript ? Le legacy du cours tourne à environ 8 µs par comparaison, ce qui donne environ 40 ms pour 5 000 adresses, tout près de vos 50 ms. Qu'est-ce qui vous fait penser que vous serez 10 fois plus rapides ?

➡️ Oui, la prédiction s'écrit en chiffres (coût supposé par comparaison, donc X ms), et l'ADR la confrontera au point de repère du cours.

---

❓ **Q3 - B1 : 95 % de rappel et zéro faux rattachement en même temps** : pour dire « elle n'existe pas », il faut une règle de rejet (distance maximale, normalisation des accents et de la casse). Quelle est la vôtre ? Et quelle adresse inexistante votre générateur produit-il ? Un numéro qui n'existe pas sur une rue réelle (« 250 rue X » alors que la rue s'arrête au 120) est à une ou deux fautes d'une vraie adresse. Votre règle le rattacherait à tort.

➡️ Oui, la règle de rejet s'écrit dans le critère d'acceptation, et le cas inexistant est choisi pour la mettre réellement à l'épreuve.

---

❓ **Q4 - B1 : les trigrammes « quelques dizaines de candidats »** : des trigrammes comme « rue », « ave » ou « de  » sont partagés par des dizaines de milliers d'adresses. Avec quelle règle de sélection descendez-vous à quelques dizaines (nombre minimal de trigrammes communs, les k meilleurs) ? Si vous gardez tout ce qui partage au moins un trigramme, vous retombez presque sur la force brute.

➡️ Oui, la règle de sélection est écrite, et le nombre de candidats par recherche est journalisé pour vérifier la prédiction.

---

❓ **Q5 - B1 : pg_trgm « derrière à cause de l'aller-retour »** : un aller-retour en local coûte de l'ordre de 0,1 à 1 ms, face à un seuil de 50 ms. Votre prédiction porte-t-elle seulement sur le classement, ou sur un écart chiffré ? Autre point : pg_trgm classe par similarité de trigrammes, pas par Levenshtein. Prédisez-vous le même taux de rappel de 95 % ?

➡️ Oui : la prédiction chiffre l'écart, et pg_trgm se juge aussi sur le rappel et sur le zéro faux rattachement, pas seulement sur le p95.

---

❓ **Q6 - B1 : les sorties attendues de l'instance de référence** : pour le numéro inversé, est-ce que 12 et 21 existent tous les deux parmi les 15 adresses ? Si 21 n'existe pas, le test ne piège rien. Pour la même rue dans deux communes, la saisie contient-elle la commune ? Sinon, quelle réponse attendez-vous ?

➡️ Oui : 12 et 21 existent tous les deux, la saisie porte la commune, et chaque saisie a sa sortie attendue écrite dans la fiche.

---

❓ **Q7 - B2 : votre point à trancher (FIFO)** : les créneaux sont hors du périmètre de la V1. Il ne reste donc que la remise en file pour justifier un tas ou des seaux. La gardez-vous ? À quelle fréquence le générateur ou la simulation produit-il des remises en file ?

➡️ Oui, on garde la remise en file avec une fréquence chiffrée. La prédiction dit franchement qu'en son absence, l'écart entre les approches est nul.

---

❓ **Q8 - B2 : la taille réelle de la file** : vous écrivez « file de 600 / 3 000 / 9 000 commandes ». Mais si chaque commande est attribuée à son arrivée, la file ne contient à un instant donné que les commandes en attente, peut-être une poignée. Avec log₂(10) ≈ 3, sur quoi repose « les seaux battent le tas à la grande échelle » ?

➡️ Oui, la taille de la file s'exprime en commandes en attente au pic. La prédiction en découle.

---

❓ **Q9 - Cohérence des budgets entre briques** : B3 vise 10 ms par trajet, appelé « des dizaines de fois ». Le top 5 de B2 sur 120 coursiers demande-t-il 120 temps de trajet ? Le 2-opt de B4 sur 15 arrêts demande environ 225 paires. Avec 10 ms par appel, B2 et B4 ne tiennent pas leurs 5 ms et 50 ms. Les seuils de B2 et B4 incluent-ils le temps de trajet ? Combien d'appels à B3 comptez-vous par commande ?

➡️ Oui : la fiche donne le nombre d'appels à B3 par commande, dit si les seuils de B2 et B4 incluent les trajets, et les 10 ms en sont déduits.

---

❓ **Q10 - Le lien entre vos seuils en ms et la promesse des deux heures** : 600 commandes par heure, c'est une commande toutes les 6 s. Aucun de vos seuils en millisecondes ne fait casser la promesse. Ce qui la fait casser, c'est le nombre de coursiers et la durée des tournées. Quelle brique produit la mesure « à partir de N commandes par heure, ça casse » ? Les seuils en ms sont-ils là pour l'expérience client, ou pour la promesse ?

➡️ Oui : B4 (insertion refusée faute de pouvoir tenir les heures limites) donne la mesure du seuil de commandes par heure. Les seuils en ms se justifient à part.

---

❓ **Q11 - B3 : l'heuristique d'A\*** : quelle « vitesse maximale » utilisez-vous ? Si ce n'est pas le maximum sur toutes les arêtes du réseau vélo, l'heuristique peut surestimer, et A\* rend un chemin faux plus vite. Quelle approche le piège du pont attrape-t-il précisément ? Dijkstra le gère sans problème.

➡️ Oui : vitesse maximale = maximum sur les arêtes vélo, et l'instance du pont est construite pour qu'une heuristique trop optimiste donne une mauvaise réponse.

---

❓ **Q12 - B3 : chiffrer la prédiction** : avec 46 565 nœuds, Dijkstra simple fait environ 2,2·10⁹ opérations, donc combien de secondes ? Vos Dijkstra s'arrêtent-ils dès que la cible est fixée, ou parcourent-ils tout le graphe ? Quel facteur attendez-vous entre les tableaux compacts et les listes d'adjacence : 1,5, 3, 10 ? Et quelle part des nœuds A\* fixe-t-il par rapport à Dijkstra ? Le cours montre un piège où A\* fixe exactement autant de nœuds que Dijkstra.

➡️ Oui, chaque affirmation reçoit un nombre : temps à la grande échelle, facteur entre tableaux compacts et listes, part des nœuds fixés par A\*. L'arrêt anticipé est précisé.

---

❓ **Q13 - B4 : d'où partent les colis ?** : le coursier a un point de départ et une caisse. Mais la marchandise, où la charge-t-il ? Dans un entrepôt unique, chez le commerçant, ou est-elle déjà dans la caisse ? Selon la réponse, « insérer dans la tournée en cours » veut dire ajouter un arrêt de livraison ou un couple ramassage + livraison. Et le sac à dos se pose à des moments différents.

➡️ Oui, le modèle se fixe en une phrase dans le besoin de B4. Les questions sur le sac à dos et sur la qualité de tournée viendront au tour suivant.

---

❓ **Q14 - B4 : « au moins 95 % du montant optimal »** : en moyenne, ou sur chaque instance ? Votre propre instance met le glouton à 67 % (60 € contre 90 €). Le glouton échoue-t-il alors au critère ? Par ailleurs, la programmation dynamique en O(n × capacité) suppose des volumes en litres entiers. Le générateur les tire-t-il entiers ?

➡️ Oui : 95 % en moyenne sur les instances générées, avec le pire cas reporté dans l'ADR, et des volumes entiers en litres dans le générateur.

---

Répondez par numéro (« oui » accepte ma recommandation). Le tour suivant ira chercher ce qui dépend de Q1, Q7 et Q13.

### Utilisateur (15:40:34)

Nos réponses au premier tour.

Q1 — Découpage des échelles
Les trois échelles sont des disques centrés sur le dépôt (rive droite), découpés dans le référentiel et le réseau du cours :
petite = rayon 2 km, moyenne = rayon 6 km, grande = tout (229 329 adresses, 46 565 carrefours). [rayons à valider]
Pour garder un réseau connexe, on ne conserve que la plus grande composante connexe du sous-réseau, et seulement les adresses dont le carrefour le plus proche est dans cette composante.
Les tailles réelles des échelles petite et moyenne seront écrites dans la fiche après le premier découpage.

Q2 — Force brute chiffrée
On prend le repère du cours : 8 µs par comparaison.
Petite ≈ 5 000 × 8 µs = 40 ms (à la limite des 50 ms). Grande = 229 329 × 8 µs ≈ 1,8 s.
Même optimisée (deux lignes au lieu de la matrice, arrêt dès que la distance dépasse 2), on compte 1 à 2 µs par comparaison, soit 230 à 460 ms à la grande échelle.
Prédiction : la force brute tient la petite échelle de justesse et échoue à la moyenne et à la grande.

Q3 — Règle de rejet
1. Normalisation : minuscules, accents retirés, abréviations développées (av → avenue, bd → boulevard), espaces compactés.
2. La saisie est découpée en numéro / voie / commune.
3. On rattache si la voie et la commune sont à une distance de Levenshtein ≤ 2, le numéro identique, et un seul candidat au meilleur score. Sinon : « adresse inexistante ».
Le générateur ne met des fautes que dans le nom de la voie, jamais dans le numéro : un mauvais numéro mène à une mauvaise porte, on ne le corrige pas.
Cas inexistants générés :
- un numéro au-delà du dernier de la rue (« 250 rue X » quand la rue s'arrête au 120), rejeté par la règle du numéro exact ;
- une voie qui n'existe pas dans la commune.

Q4 — Sélection des candidats par trigrammes
Les trigrammes sont tirés du nom de la voie seulement, après retrait des mots vides (rue, avenue, de, la, du, des…).
On ne garde que les 50 candidats qui partagent le plus de trigrammes avec la saisie, puis on applique la règle de rejet sur ces 50.
On journalise le nombre de candidats par recherche. Prédiction : 50 en p95, contre 229 329 pour la force brute.

Q5 — pg_trgm
Écart chiffré : trigrammes en mémoire ≈ 1 ms en p95, pg_trgm ≈ 3 à 5 ms (aller-retour et planificateur). Les deux tiennent les 50 ms. [à valider]
Rappel : pg_trgm renvoie ses 10 meilleurs par similarité, puis on applique la même règle de rejet en TypeScript.
Prédiction : même rappel que les trigrammes en mémoire si la bonne adresse est dans ces 10, sauf pour les noms de voie courts (une faute y casse une grande part des trigrammes). On prédit un rappel de 90 à 95 % pour pg_trgm.
pg_trgm se juge sur le p95, sur le rappel et sur l'absence de faux rattachement.

Q6 — Instance de référence de la brique 1 (sorties attendues)
15 adresses tirées du référentiel du cours, dont le 12 ET le 21 d'une même rue, et une même voie dans deux communes. Chaque saisie porte la commune.
1. Exacte → son identifiant
2. Une lettre oubliée → la même adresse
3. Un accent oublié, commune A → l'adresse de la commune A (pas celle de la commune B)
4. « 21 » avec une faute dans la voie → le 21, pas le 12
5. « 250 » sur une rue qui s'arrête avant → inexistante
6. Une voie inexistante → inexistante
Chaque saisie et sa sortie attendue sont écrites dans la fiche.

Q7 — Remise en file
Elle est gardée : une commande retourne en file quand la brique 4 refuse son insertion chez les 5 coursiers proposés. Elle garde son heure limite et est retentée au prochain retour d'un coursier au dépôt.
Sa fréquence n'est pas générée : elle sort de la simulation et elle est journalisée.
Prédiction : moins de 5 % sous le seuil de saturation, puis une croissance rapide au-delà. [à valider]
Sans remise en file, l'ordre d'arrivée suffit et l'écart entre les approches est nul. On l'écrit tel quel.

Q8 — Taille réelle de la file
La taille de la file = le nombre de commandes en attente au pic.
Sous le seuil de saturation, on prédit moins de 20 commandes : le tas et les seaux sont indiscernables (moins d'1 µs).
Au-delà, la file croît sans cesse (jusqu'à des milliers de commandes à la grande échelle). Les seaux y gagnent d'un facteur 2 à 3 environ, mais restent tous deux sous les 10 µs. [à valider]
Prédiction honnête : le choix se fera sur la simplicité et le traitement correct des égalités, pas sur la vitesse.

Q9 — Budget de temps et appels à la brique 3
Budget de bout en bout : une commande confirmée en moins d'1 s en p95.
Les seuils des briques 2 et 4 se mesurent hors temps de trajet, avec les temps déjà calculés.
Appels à la brique 3 par commande :
- brique 2 : un temps de retour au dépôt par coursier occupé, soit 120 au plus ;
- brique 4 : 2n par coursier testé (n arrêts, n ≤ 15), sur 5 coursiers, soit 150 au plus.
Total ≈ 270 appels. Seuil déduit pour la brique 3 : p95 ≤ 3 ms par appel.

Q10 — Ce qui mesure la casse de la promesse
C'est la brique 4 : une commande est refusée quand aucune insertion ne tient toutes les heures limites.
Seuil de la promesse : le nombre de commandes par heure à partir duquel plus d'1 % des commandes sont refusées ou livrées en retard. [1 % à valider]
On le mesure en rejouant la journée avec un nombre d'arrivées multiplié par 1, 1,5, 2, 3…
Les seuils en ms, eux, servent l'expérience client (confirmation en moins d'1 s) et la tenue du calcul au pic.

Q11 — Heuristique d'A*
Vitesse maximale = le maximum de longueur / temps sur toutes les arêtes vélo du réseau, ce qui garantit qu'A* ne surestime jamais.
Piège de l'instance : une piste rapide sur le pont. Avec une vitesse moyenne à la place de la vitesse maximale, A* rend le chemin le plus long. Sortie attendue : le vrai temps minimal.

Q12 — Brique 3 chiffrée à la grande échelle (46 565 carrefours, environ 115 000 arcs)
Tous les Dijkstra s'arrêtent dès que la cible est fixée.
- Dijkstra simple : chaque étape parcourt tous les nœuds, donc l'arrêt anticipé gagne peu. Prédiction : 0,2 à 2 s par requête, échec.
- Dijkstra avec tas : environ 15 ms sur tout le graphe. Pour un trajet local (2 à 3 km dans une métropole de 20 km), il ne fixe que 5 à 10 % des nœuds, soit 1 à 3 ms : juste au seuil.
- A* : il fixe 2 à 4 fois moins de nœuds que Dijkstra avec tas, soit 0,5 à 1 ms. Il passe.
- Tableaux compacts contre listes d'adjacence : facteur 2. [à valider]
Piège connu : quand le trajet traverse la Garonne loin d'un pont, A* fixe presque autant de nœuds que Dijkstra. On l'ajoute à l'instance de référence.

Q13 — D'où partent les colis
Un dépôt unique sur la rive droite. La commande n'a qu'une adresse, celle de livraison, donc le colis part forcément d'un point commun.
Une tournée = dépôt → livraisons → dépôt.
« Insérer dans la tournée en cours » = insérer dans la prochaine tournée d'un coursier, tant qu'il n'est pas reparti du dépôt.
Conséquence pour la brique 2 : les « 5 coursiers les plus proches » sont ceux qui seront de retour au dépôt le plus tôt (le temps restant de leur tournée + leur trajet de retour, calculé par la brique 3).

Q14 — 95 % et volumes
95 % se mesure en moyenne sur les instances générées ; le pire cas est reporté dans l'ADR.
L'instance de référence (67 %) est faite pour montrer le piège du glouton : elle n'est pas soumise au critère.
Volumes : litres entiers (1 à 60 L), caisses de 100 à 200 L, montants tirés à part. [à valider]
Une commande plus grosse que toutes les caisses est refusée d'office.

Passe au tour 2 : le sac à dos et la qualité des tournées.

### Claude (15:42:04)

Avant le tour 2, deux de vos réponses du tour 1 se contredisent :

- **Distance des trajets :** en Q12, vous prévoyez des trajets locaux de 2 à 3 km. En Q13, tout passe par un dépôt unique, y compris à l'échelle de toute la métropole.
- **Taille des tournées :** les volumes de Q14 (1 à 60 L, caisses de 100 à 200 L) font environ 5 commandes par caisse. Vous annoncez pourtant des tournées de 5 à 15 arrêts.

Ces deux points ouvrent le tour, puis viennent le sac à dos et la qualité des tournées. Les questions sur la taille des instances de chargement (10 à 30 candidats) attendent Q15 et Q17.

---

❓ **Q15 - B4 : la règle de départ du coursier** : dans votre modèle, on ne peut insérer une commande que tant que le coursier n'est pas reparti. Quand quitte-t-il le dépôt ? Dès qu'il a une commande, quand sa caisse est pleine, quand l'heure limite la plus proche l'y oblige ? Cette règle fixe à la fois la durée des tournées, le moment où le sac à dos se pose et le seuil de saturation. Autre point : le CDC définit la tournée en cours comme « les arrêts qu'un coursier n'a pas encore faits ». Vous la remplacez par « la prochaine tournée ». C'est un écart au cahier des charges, à défendre.

➡️ Oui, la règle de départ s'écrit dans le besoin de B4, et l'écart à la définition du CDC est assumé et justifié en une phrase (le colis ne peut pas rejoindre un coursier déjà parti).

---

❓ **Q16 - Le débit théorique, avant toute mesure** : avec vos volumes (1 à 60 L, environ 30 L en moyenne) et vos caisses (environ 150 L), une tournée emporte environ 5 commandes. Combien de temps dure une tournée dépôt → 5 livraisons → dépôt, temps de remise à la porte compris ? Si c'est environ 1 h, 40 coursiers livrent environ 200 commandes par heure, et votre objectif du §2 (600 par heure) casse dès la petite échelle. Ce calcul de coin de table est votre première prédiction du seuil. L'avez-vous fait ? Et les « 5 à 15 arrêts » tiennent-ils avec ces volumes ?

➡️ Oui : la fiche écrit ce calcul (coursiers × tournées par heure × commandes par tournée) comme prédiction du seuil, puis aligne les volumes, les caisses et la taille des tournées sur ce calcul.

---

❓ **Q17 - B4 : pourquoi maximiser le montant ?** : la promesse est de livrer toutes les commandes en deux heures. Laisser au dépôt une commande de faible montant, c'est risquer son heure limite. Que devient une commande laissée par le sac à dos ? Pourquoi les euros sont-ils le bon objectif plutôt que de tenir les heures limites ? La fondatrice posera la question le 5 mars.

➡️ Oui : la fiche dit ce que devient une commande laissée (remise en file avec son heure limite), et justifie le montant comme l'objectif quand la caisse ne peut pas tout prendre.

---

❓ **Q18 - B4 : « insertion + 2-opt quasi optimale », par rapport à quoi ?** : quelle est la mesure de qualité d'une tournée : la durée totale, la marge sur les heures limites ? Et quelle référence vous dit qu'elle est « quasi optimale » ? Pour le recuit, comparez-vous à temps égal ou à qualité égale ? Ses paramètres (température de départ, refroidissement, nombre d'itérations) se fixent comment, et avant la mesure ?

➡️ Oui : la mesure de qualité et la référence s'écrivent dans le critère d'acceptation de B4, et le recuit est comparé à temps de calcul égal, avec des paramètres fixés avant la mesure.

---

❓ **Q19 - B4 : le 2-opt sur un réseau à sens uniques** : le gain d'un 2-opt en temps constant, vu en cours, suppose que A→B coûte autant que B→A. Votre réseau a des sens uniques. Inverser un segment change le coût de tous ses arcs intérieurs, et peut faire rater une heure limite au milieu du segment. Chaque mouvement coûte alors O(n), et une passe O(n³). Votre complexité et votre prédiction en tiennent-elles compte ?

➡️ Oui : la fiche écrit O(n) par mouvement (recalcul du segment et des heures limites), et l'instance de référence contient un sens unique dans la tournée.

---

❓ **Q20 - Recompter les appels à B3** : le 2-opt a besoin des temps entre toutes les paires d'arrêts de la tournée, soit environ n² et non 2n, pour 5 coursiers. Et pour B2, les 120 « temps de retour au dépôt » visent une destination fixe. Changent-ils à chaque commande ? Leur tournée est déjà planifiée, donc son heure de retour est connue. Vos 270 appels et vos 3 ms tiennent-ils encore ?

➡️ Oui : on recompte par brique en disant ce qui se calcule une fois par tournée et ce qui se calcule à chaque commande, et le seuil de B3 est recalculé.

---

❓ **Q21 - B3 : la longueur réelle des trajets** : avec un dépôt unique, chaque tournée commence et finit au dépôt. À l'échelle de la métropole, les trajets font jusqu'à 15 à 20 km, pas 2 à 3. Dijkstra avec tas fixera alors bien plus de 5 à 10 % des nœuds. Votre prédiction « 1 à 3 ms, juste au seuil » repose-t-elle sur la distribution réelle des trajets de votre modèle ?

➡️ Oui : la prédiction de B3 se refait sur les distances dépôt → livraison et livraison → livraison de chaque échelle, journalisées par le banc.

---

❓ **Q22 - La géographie de la grande échelle** : depuis un dépôt sur la rive droite, à 15 km/h en vélo cargo, combien de kilomètres atteint-on en moins de deux heures, attente au dépôt comprise ? Si une partie de la métropole est hors de portée, la promesse casse à la grande échelle pour une raison de distance, pas de débit. Votre mesure du seuil sait-elle séparer les deux causes ?

➡️ Oui : la fiche donne le rayon atteignable en 2 h, et le banc journalise la cause de chaque refus (trop loin, ou plus de coursier disponible à temps).

---

❓ **Q23 - Q10 : d'où vient un retard ?** : si B4 n'insère que ce qui tient les heures limites, et que la simulation est déterministe, aucune commande ne peut être livrée en retard. Votre « plus de 1 % de refusées ou livrées en retard » se réduit donc aux refus. Avez-vous un temps de remise à la porte ou de chargement au dépôt, en minutes ? Autre point : les multiplicateurs 1, 1,5, 2, 3 ne situent le seuil qu'à ±25 %. Est-ce assez précis pour répondre à la fondatrice ? Et multipliez-vous toute la journée ou seulement le pic ?

➡️ Oui : on fixe un temps de remise et un temps de chargement en minutes, on écrit que le critère se compte en refus, on resserre les multiplicateurs autour du seuil, et on multiplie le flux de toute la journée.

---

❓ **Q24 - B1 : une comparaison équitable avec pg_trgm** : en mémoire, vous gardez 50 candidats, tirés du nom de voie sans les mots vides. Pour pg_trgm, vous en gardez 10, sur un champ dont vous ne dites rien. Si pg_trgm a moins de rappel, l'ADR ne saura pas si ça vient de la méthode, du 10 contre 50 ou de la normalisation. Le problème des noms de voie courts touche d'ailleurs aussi vos trigrammes en mémoire. Pourquoi les traiter différemment ?

➡️ Oui : même nombre de candidats et même champ normalisé pour les deux. La prédiction sur les noms courts s'applique aux deux.

---

❓ **Q25 - B1 : où est vraiment le coût des trigrammes ?** : pour compter les trigrammes partagés, il faut parcourir les listes d'entrées de chaque trigramme. Celles de « sai », « ain » ou « int » (toutes les voies « Saint-… ») sont très longues. Indexez-vous les 229 329 adresses, ou les couples (voie, commune) distincts ? Votre prédiction de 1 ms repose sur la longueur de la plus longue liste. La connaissez-vous ?

➡️ Oui : la fiche dit ce qui est indexé, et le banc journalise la longueur des listes parcourues en plus du nombre de candidats.

---

❓ **Q26 - B3 : l'assertion du piège de la Garonne** : l'instance de référence teste un résultat. Or le piège de la Garonne est un phénomène de performance : A\* fixe presque autant de nœuds que Dijkstra. Qu'est-ce que le test vérifie exactement : le temps rendu, le nombre de nœuds fixés ? Et 7 nœuds suffisent-ils pour le pont, le sens unique, le nœud injoignable et la Garonne réunis ?

➡️ Oui : le test vérifie le temps minimal et que A\* fixe au plus autant de nœuds que Dijkstra. L'instance grandit autant qu'il le faut (environ 10 nœuds), avec un tableau des sorties attendues.

---

Répondez par numéro. Le tour 3 portera sur la taille des instances de chargement (selon Q15 et Q17) et sur la cohérence finale des seuils.

### Utilisateur (15:44:46)

Nos réponses au tour 2.

Contradictions du tour 1
- Distance des trajets : les temps dépôt ↔ tout point se calculent une seule fois (un Dijkstra complet depuis le dépôt sur le graphe, un autre sur le graphe inversé) et se gardent en cache. Les appels à B3 faits à chaque commande ne portent plus que sur les trajets entre arrêts d'une même tournée. La prédiction de Q12 ne s'applique qu'à eux ; Q21 refait le reste.
- Taille des tournées : on change les volumes (Q16). Commandes de 2 à 40 L (environ 15 L en moyenne), caisses de 100, 150 ou 200 L, soit environ 10 commandes par caisse. Tournées de 5 à 10 arrêts.

Q15 — Règle de départ (B4)
Le coursier quitte le dépôt à la première de ces trois conditions :
(a) sa caisse ne peut plus prendre la commande suivante ;
(b) attendre davantage ferait rater l'heure limite d'une commande déjà chargée ;
(c) 15 minutes se sont écoulées depuis sa première commande chargée. [à valider]
Le sac à dos se pose à ce moment-là.
Écart au CDC, assumé : la « tournée en cours » est pour nous la tournée en préparation au dépôt. Un colis ne peut pas rejoindre un coursier déjà parti, puisque tout part d'un dépôt unique.

Q16 — Débit théorique, première prédiction du seuil (échelle moyenne, rayon 6 km, 15 km/h)
Tournée de 8 livraisons :
- chargement 5 min ;
- aller 16 min (4 km en moyenne) ;
- 7 trajets entre livraisons de 4 min (1 km) = 28 min ;
- 8 remises de 3 min = 24 min ;
- retour 16 min.
Total ≈ 90 min, donc 40 coursiers × 8 commandes / 1,5 h ≈ 210 commandes/heure.
Prédiction du seuil : environ 5 commandes par vélo et par heure, soit environ 200/h avec 40 vélos à l'échelle moyenne. Il en faudrait environ 120 pour tenir le pic de 600/h.
À la petite échelle (10 vélos, 600 commandes en une heure), la promesse casse forcément. Cette échelle sert à observer la casse.
§2 est corrigé dans ce sens : l'objectif n'est plus de tenir 600/h, mais de dire à la fondatrice combien de commandes un vélo tient par heure et combien de vélos il faut pour son pic.

Q17 — Objectif du sac à dos
Au départ, les commandes qui ne tiendraient pas une tournée de plus (leur heure limite tombe avant le prochain départ possible) sont chargées d'office : c'est une contrainte dure.
Le sac à dos ne départage que le reste, au montant : à promesse tenue égale, on livre d'abord le chiffre d'affaires.
Une commande laissée retourne en file avec son heure limite, et sera chargée d'office au départ suivant si elle devient urgente.

Q18 — Qualité d'une tournée
Mesure : la durée totale de la tournée (du départ du dépôt au retour), avec toutes les heures limites tenues comme contrainte dure.
Référence : l'optimum exact par programmation dynamique de Held-Karp sur les tournées de 10 arrêts au plus (10² × 2¹⁰ ≈ 100 000 états).
« Quasi optimale » = au plus 5 % au-dessus de l'optimum en moyenne ; le pire cas est reporté.
Le recuit est comparé à temps de calcul égal (même budget, 20 ms par tournée), avec des paramètres fixés avant la mesure :
- température de départ = le coût moyen d'un mouvement dégradant, mesuré sur 100 mouvements au hasard ;
- refroidissement géométrique 0,995 ;
- graine fixe. [à valider]

Q19 — 2-opt sur sens uniques
On l'accepte : O(n) par mouvement (recalcul du segment inversé et des heures limites), O(n³) par passe. Avec n ≤ 10, cela fait environ 1 000 opérations : négligeable.
L'instance de référence de B4 contient un sens unique dans la tournée, tel qu'inverser le segment fait rater une heure limite.

Q20 — Appels à B3, recomptés
- B2 : 0 appel par commande. L'heure de retour de chaque coursier est connue dès que sa tournée est planifiée ; B2 trie ces heures.
- Trajets dépôt ↔ point : en cache (2 Dijkstra complets au démarrage).
- B4 : 2k appels par coursier testé (de la nouvelle commande vers les k arrêts, et retour), sur 5 coursiers : 100 appels pour k = 10. Les temps entre arrêts déjà là sont gardés dans la tournée et réutilisés par le 2-opt et le recuit.
Seuil de B3 recalculé : (1 s − 50 ms pour B1 − 5 ms pour B2 − 50 ms pour B4) / 100 ≈ 8 ms par appel en p95.

Q21 — Longueur réelle des trajets
Les appels faits à chaque commande sont des trajets entre arrêts : environ 1 km à l'échelle moyenne, 1 à 3 km à la grande. Les longs trajets dépôt ↔ point sont en cache.
Prédiction maintenue pour ces trajets : Dijkstra avec tas 1 à 3 ms, A* 0,5 à 1 ms.
Coût du cache au démarrage à la grande échelle : 2 Dijkstra complets d'environ 15 ms.
Le banc journalise la distribution des distances par échelle pour vérifier tout ça.

Q22 — Rayon atteignable en 2 h
Théorique (départ immédiat, livrée en premier) : 2 h − 5 min de chargement − 3 min de remise = 112 min, soit 28 km de réseau, environ 21 km à vol d'oiseau.
En pratique (15 min d'attente au dépôt, 4 arrêts avant) : environ 60 min de route, soit environ 9 km à vol d'oiseau.
Prédiction : à la grande échelle, les communes les plus éloignées du dépôt cassent la promesse pour une raison de distance.
Le banc journalise la cause de chaque refus : « trop loin » (même un départ immédiat ne tient pas) ou « pas de coursier à temps ».

Q23 — Retards et précision du seuil
Le temps de remise est de 3 min, le chargement au dépôt de 5 min. [à valider]
La simulation est déterministe, donc le critère se compte en refus : le seuil est le débit à partir duquel plus d'1 % des commandes sont refusées.
On multiplie le flux de toute la journée, profil du pic compris.
Le seuil est cherché par dichotomie entre le dernier débit tenable et le premier qui casse, à ±5 % près.

Q24 — Comparaison équitable pour B1
Pour les deux approches : même champ (voie normalisée sans mots vides, plus la commune), même nombre de candidats (50), puis la même règle de rejet en TypeScript.
Pour pg_trgm : une colonne normalisée avec un index GIN, ORDER BY similarity LIMIT 50.
Prédiction commune aux deux : un rappel plus faible sur les voies de moins de 6 lettres.

Q25 — Ce qu'on indexe
On indexe les couples (voie, commune) distincts (environ 10 000, à confirmer), pas les 229 329 adresses. Le numéro se vérifie ensuite dans une Map (voie, commune) → numéros.
Les listes les plus longues seront celles de « sai », « ain », « int » (les voies Saint-…) et de « che » (chemin).
Prédiction : la plus longue liste fait moins de 10 % des voies, et une recherche parcourt moins de 5 000 entrées, soit moins de 0,5 ms.
Le banc journalise la longueur des listes parcourues et le nombre de candidats.

Q26 — Instance de B3
Un graphe d'environ 12 nœuds avec un pont, un sens unique, un nœud injoignable et une rivière franchissable loin du trajet direct.
Un tableau de requêtes (départ, arrivée) avec, pour chacune, le temps attendu.
Le test vérifie :
- le temps minimal rendu par les trois algorithmes ;
- le nombre de nœuds fixés par A* ≤ celui de Dijkstra ;
- pour la requête qui traverse la rivière, le nombre de nœuds fixés par chacun, pour documenter le piège : A* en fixe au moins 80 % de ce que fixe Dijkstra.

Passe au tour 3.

### Claude (15:46:18)

Le tour 2 a réglé l'essentiel des contradictions. Il en reste trois à trancher, les autres questions de ce tour vous demandent de justifier ce que vous avez déjà choisi :

- la règle de départ (a) rend le sac à dos inutile ;
- le budget du recuit dépasse le seuil de B4 ;
- votre référence exacte pour les tournées coûte assez peu pour être votre solution de production.

---

❓ **Q27 - Quand le sac à dos a-t-il vraiment à choisir ?** : la condition de départ (a) fait partir le coursier dès que sa caisse ne peut plus prendre la commande suivante. On ne lui assigne donc jamais plus que ce qu'elle contient, et le sac à dos n'a rien à départager. Dans quelle situation concrète a-t-il plus de candidats que de litres ? Si c'est quand plusieurs commandes attendent en file au retour d'un coursier, c'est le cas saturé, et il faut le dire. Et si les seules commandes urgentes dépassent déjà la caisse, laquelle part ?

➡️ Oui : le sac à dos se pose quand un coursier revient au dépôt devant une file plus grosse que sa caisse, c'est-à-dire au-delà du seuil. La fiche le dit. Quand les commandes urgentes dépassent la caisse, on les départage par heure limite et non par montant.

---

❓ **Q28 - Held-Karp coûte trop peu pour n'être qu'une référence** : 10 × 10 × 2¹⁰ ≈ 100 000 transitions, soit quelques millisecondes, sous vos 50 ms. Le 5 mars, le jury demandera pourquoi vous ne mettez pas l'optimum exact en production. Quelle mesure justifierait insertion + 2-opt à la place : le temps au p95, la croissance au-delà de 10 arrêts, la marge pour 5 coursiers testés ?

➡️ Oui : Held-Karp est mesuré comme une troisième approche, et l'ADR tranche avec des chiffres. La prédiction dit à partir de combien d'arrêts il sort du budget.

---

❓ **Q29 - Le budget du recuit** : 20 ms par tournée sur 5 coursiers testés, ça fait 100 ms, alors que le seuil de B4 est de 50 ms par commande. Et que veut dire « à temps égal » si insertion + 2-opt finit en quelques dizaines de microsecondes ? Le recuit tourne-t-il sur les 5 coursiers, ou seulement sur celui qu'on a retenu ?

➡️ Oui : le recuit ne tourne que sur la tournée du coursier retenu, avec un budget qui fait tenir B4 sous 50 ms. « À temps égal » se remplace par : qualité de chaque approche avec son temps mesuré, face au même budget de 50 ms.

---

❓ **Q30 - La répartition entre coursiers au dépôt** : tous les coursiers présents au dépôt ont une heure de retour égale à « maintenant ». B2 les classe donc à égalité. Comment ces égalités se départagent-elles, de façon déterministe ? Les commandes se répartissent-elles entre tous les coursiers qui attendent ? Si oui, en dehors du pic, chacun part au bout de 15 min avec 2 ou 3 commandes, et non 8. Le calcul de Q16 se place-t-il en régime saturé (caisses pleines, environ 10 commandes) ou en régime normal ?

➡️ Oui : B4 choisit, parmi les 5 coursiers, celui dont la tournée s'allonge le moins, avec l'identifiant pour départager. Le calcul de Q16 s'écrit en régime saturé, puisque c'est là que se trouve le seuil.

---

❓ **Q31 - Ce que compte le 1 %** : vous le mesurez sur toute la journée. Or 600 des 3 000 commandes tombent sur une seule heure : 30 % de refus au pic ne font que 6 % sur la journée, et une casse brève peut passer inaperçue. La fondatrice demande « par heure ». Le 1 % se calcule-t-il heure par heure ? Une commande remise en file devient-elle « refusée » au moment où même un départ immédiat ne tient plus son heure limite ? Et les refus « trop loin » comptent-ils dans le 1 %, alors qu'aucun débit ne les guérit ?

➡️ Oui : le 1 % se calcule sur l'heure la plus chargée, une commande est refusée au moment où sa livraison à temps devient impossible, et les refus « trop loin » se comptent à part.

---

❓ **Q32 - « Combien de vélos pour son pic »** : votre §2 promet maintenant deux nombres. Le premier, les commandes par vélo et par heure, sort de votre dichotomie sur le flux. Le second suppose que doubler les vélos double le débit, et ce n'est pas linéaire : plus de vélos, c'est des caisses moins pleines et plus d'allers-retours. Le mesurez-vous en faisant varier le nombre de coursiers à flux fixé, ou l'extrapolez-vous ?

➡️ Oui : une deuxième dichotomie, sur le nombre de coursiers au flux du pic, donne le nombre de vélos. La prédiction de 120 vélos sera confrontée à cette mesure.

---

❓ **Q33 - Où tombent les commandes ?** : votre aller moyen de 4 km (Q16) et votre rayon de 9 km (Q22) dépendent de la répartition des adresses de livraison. Le générateur les tire-t-il uniformément parmi les adresses du disque, ce qui pèse vers les zones denses, ou uniformément dans l'espace ? Et quel est le profil horaire de la grande échelle, une journée de soldes à 9 000 commandes ? Quelle part tombe à l'heure de pointe ?

➡️ Oui : uniforme parmi les adresses du référentiel dans le disque, et le même profil horaire qu'à l'échelle moyenne (20 % au pic). La distance moyenne réelle est journalisée pour corriger Q16.

---

❓ **Q34 - B3 : combien de nœuds pour 1 km ?** : 46 565 carrefours sur une métropole d'environ 580 km², cela fait autour de 80 à quelques centaines de carrefours par km². Un Dijkstra sur 1 km fixe donc quelques centaines de nœuds, soit environ 1 % du graphe et non 5 à 10 %. On parle alors de 0,1 à 0,3 ms, pas de 1 à 3 ms. Avec des écarts aussi petits, l'avantage d'A\* reste-t-il mesurable au-dessus du bruit de mesure ? Et que décide l'ADR si toutes les variantes passent à 8 ms d'un facteur 10 ?

➡️ Oui : la prédiction s'écrit en nœuds fixés (densité × surface), puis en temps. L'ADR prévoit dès maintenant de trancher sur un second critère (la mémoire, ou le temps du cache au démarrage) si toutes les variantes tiennent le seuil.

---

❓ **Q35 - B1 : GIN et le tri par similarité** : un index GIN pg_trgm sert au filtre `%` (seuil de similarité), pas au tri. `ORDER BY similarity(...) LIMIT 50` sans `WHERE ... %` fait un parcours complet de la table. Avez-vous vérifié avec `EXPLAIN ANALYZE` quelle requête utilise vraiment l'index ? Si vous ajoutez le filtre `%`, son seuil (0,3 par défaut) devient un réglage qui joue sur le rappel des voies courtes.

➡️ Oui : la fiche écrit la requête exacte et son plan vérifié par `EXPLAIN ANALYZE`. Si `%` est utilisé, son seuil est fixé avant la mesure et cité dans la prédiction sur les voies courtes.

---

❓ **Q36 - B1 : quels mots vides, et le type de voie** : vous retirez « rue » et « avenue », mais vous citez « che » (chemin) parmi les longues listes. Chemin, allée, impasse, cours, quai et place sont-ils aussi des mots vides ? Si le type de voie disparaît des trigrammes, « rue Victor Hugo » et « cours Victor Hugo » deviennent le même candidat. La règle de rejet compare-t-elle ensuite la voie complète, type compris ?

➡️ Oui : tous les types de voie sont retirés des trigrammes, la liste est écrite dans la fiche, et la règle de rejet compare la voie complète, type compris. L'instance de référence ajoute un couple rue / cours d'un même nom.

---

❓ **Q37 - B4 : qu'est-ce qui change d'une échelle à l'autre ?** : des tournées de 5 à 10 arrêts et des caisses de 100 à 200 L, c'est pareil aux trois échelles. Seule la file en régime saturé grossit. Les mesures de B4 aux trois échelles risquent donc de donner trois fois le même chiffre. Que mesurez-vous qui grandit ? Et pourquoi le backtracking serait-il réservé à la petite échelle, si ses instances ont la même taille partout ?

➡️ Oui : la fiche dit que la taille des instances de B4 dépend du régime (normal ou saturé) plus que de l'échelle. Le backtracking tourne partout, avec un plafond de candidats écrit, et la courbe de B4 se trace en fonction du nombre de candidats.

---

Je n'ai pas de question bloquante sur l'instance de B3 (Q26). Un point à garder en tête quand même : asserter « A\* fixe au moins 80 % » fige une faiblesse dans un test, qui cassera le jour où l'heuristique s'améliore. Après ce tour, il ne restera que la vérification finale de la cohérence des seuils entre §2 et §4.

### Utilisateur (15:49:11)

Nos réponses au tour 3.

Q27 — Quand le sac à dos choisit
Avec la règle de départ (a), il n'a jamais à choisir en régime normal. Il se pose quand un coursier revient au dépôt devant une file plus grosse que sa caisse, c'est-à-dire en régime saturé, au-delà du seuil. La fiche le dit.
Ordre de chargement :
1. les commandes urgentes (celles qui ne tiendraient pas un départ de plus), départagées par heure limite puis par identifiant ;
2. s'il reste de la place, le sac à dos départage les autres au montant.
Une urgente qui ne rentre pas reste en file. Elle devient refusée au moment où sa livraison à temps devient impossible (Q31).

Q28 — Held-Karp, troisième approche mesurée
Coût n² × 2ⁿ, environ 10 ns par transition [à valider] :
- n = 10 : 100 000 transitions, environ 1 ms ;
- n = 12 : 590 000, environ 6 ms ;
- n = 13 : 1,4 M, environ 14 ms.
Prédiction : sur les 5 coursiers testés, Held-Karp sort des 50 ms autour de 12 à 13 arrêts. Avec nos caisses (environ 10 commandes), il tient. L'ADR peut donc le retenir en production, sauf si la mesure montre des tournées plus longues.
Il reste exact avec des heures limites : sans heure d'ouverture au plus tôt, arriver plus tôt sur un arrêt n'est jamais pire.

Q29 — Budget du recuit
Les 5 coursiers sont testés par insertion + 2-opt (quelques dizaines de µs chacun). Le recuit ne tourne que sur la tournée du coursier retenu, avec un budget de 40 ms, ce qui garde B4 sous 50 ms.
« À temps égal » est remplacé par : l'écart de chaque approche à l'optimum de Held-Karp, avec son temps mesuré, face au même budget de 50 ms.

Q30 — Départager les coursiers au dépôt
B2 classe par heure de retour, puis par identifiant.
B4 choisit, parmi les 5, le coursier dont la tournée s'allonge le moins, puis par identifiant. Ce critère regroupe naturellement : ajouter un arrêt à une tournée déjà prévue coûte moins qu'un aller-retour à vide. Hors pic, les coursiers partent donc avec quelques commandes, au déclenchement (b) ou (c).
Le calcul de Q16 se place en régime saturé (caisses pleines, 8 à 10 commandes), là où se trouve le seuil. En régime normal, on prédit des tournées de 2 à 5 commandes.

Q31 — Ce que compte le 1 %
- Le 1 % se calcule heure par heure, et le seuil se lit sur l'heure la plus chargée. Le banc trace la courbe des refus par heure.
- Une commande est refusée au moment où même un départ immédiat, seule dans la caisse, ne tient plus son heure limite.
- Les refus « trop loin » se comptent à part, hors du 1 %, puisque aucun débit ne les guérit.

Q32 — Combien de vélos
Une deuxième dichotomie, sur le nombre de coursiers, au flux du pic de l'échelle moyenne (600/h).
Prédiction : le besoin croît plus vite que le nombre de vélos, car plus de vélos, c'est des caisses moins pleines. On prédit 130 à 150 vélos, contre 120 en extrapolation linéaire. [à valider]

Q33 — Où tombent les commandes
- Adresses tirées uniformément parmi les adresses du référentiel dans le disque : les commandes viennent d'où les gens habitent, ce qui pèse vers les zones denses.
- Même profil horaire aux trois échelles (20 % au pic), puisque seul le volume change d'une échelle à l'autre (CDC). Grande échelle : 1 800 commandes à l'heure de pointe pour 120 coursiers.
- La distance moyenne réelle dépôt → livraison est journalisée pour corriger Q16.

Q34 — Brique 3 en nœuds fixés
Densité : 46 565 carrefours / 580 km², soit environ 80 par km² en moyenne et 200 à 300 dans Bordeaux.
Un trajet de 1 km = un disque d'environ 3 km², soit 250 à 1 000 nœuds fixés (environ 1 % du graphe) : 0,1 à 0,3 ms pour Dijkstra avec tas. A* en fixe environ trois fois moins.
Mesure : le p95 sur 10 000 requêtes, plus le nombre de nœuds fixés (déterministe, sans bruit).
Si toutes les variantes passent les 8 ms, l'ADR tranche, dans l'ordre :
1. sur le temps du cache au démarrage (2 Dijkstra complets : plusieurs secondes pour Dijkstra simple, environ 15 ms avec tas) ;
2. puis sur la mémoire (la matrice est impossible ; tableaux compacts contre listes d'adjacence) ;
3. puis sur la simplicité du code.

Q35 — Requête pg_trgm
Index GiST (gist_trgm_ops) sur une colonne normalisée « voie sans type ni mots vides + commune », le même champ que les trigrammes en mémoire (Q24).
Requête visée : SELECT … ORDER BY champ <-> $1 LIMIT 50. Le parcours des plus proches voisins par GiST n'a pas de seuil de similarité, donc pas de réglage qui joue sur les voies courtes.
Le plan vérifié par EXPLAIN ANALYZE est ajouté à la fiche avec le premier ticket de B1. Si GiST ne sert pas l'ORDER BY, on passe au filtre % sous GIN, avec un seuil fixé avant la mesure.

Q36 — Mots vides et type de voie
Retirés des trigrammes : rue, avenue, boulevard, cours, chemin, allée, impasse, place, quai, route, square, passage, résidence, cité, rond-point, esplanade, promenade, sentier, voie, parvis, et les articles de, du, des, la, le, les, l', d'. « Saint » est gardé : il départage.
La règle de rejet compare la voie complète, type compris (« rue victor hugo » est à plus de 2 de « cours victor hugo »).
L'instance de référence ajoute un « 12 rue X » et un « 12 cours X » : chaque saisie renvoie le bon, y compris « 12 rue Xx » avec une faute.

Q37 — Ce qui grandit pour B4
La taille des instances de B4 dépend du régime plus que de l'échelle :
- tournées : 5 à 10 arrêts partout. Leur courbe se trace en fonction du nombre d'arrêts, de 5 à 15 (avec des caisses agrandies pour l'occasion), pour situer la sortie de Held-Karp (Q28) ;
- chargement : le nombre de candidats dans la file au retour d'un coursier, d'environ 10 en régime normal à plusieurs centaines en régime saturé à la grande échelle. La courbe se trace en fonction de ce nombre.
Le backtracking tourne à toutes les échelles, plafonné à 25 candidats. Au-delà, il est noté « hors budget ».
Prédiction : la programmation dynamique reste sous 1 ms jusqu'à 1 000 candidats (1 000 × 200 L = 200 000 cases) ; le backtracking sort du budget vers 25 à 30.

Q26 — Remarque prise en compte
On n'asserte plus le « 80 % ». Le test vérifie le temps minimal et que A* fixe au plus autant de nœuds que Dijkstra. Les nombres de nœuds fixés sur la requête de la Garonne sont relevés par le banc, pas figés dans un test.

Passe à la vérification finale de la cohérence des seuils entre §2 et §4.

### Claude (15:50:18)

Dernier tour : la cohérence entre le §2 et le §4. En reprenant vos chiffres, j'ai trouvé deux contradictions de calcul et deux trous de définition. Le reste tient.

---

❓ **Q38 - Les échecs de B1 consomment déjà votre 1 %** : 25 % des adresses portent une faute (§3), et B1 vise 95 % de rappel sur elles. Il reste donc environ 1,25 % des commandes non rattachées, plus que tout votre budget de 1 % de refus, avant même qu'un vélo ne roule. Que devient une commande non rattachée dans la simulation ? Est-elle refusée, comptée à part, ou rattachée à la main par le service client ?

➡️ Oui : une commande non rattachée sort du flux de livraison et se compte à part (« adresse non rattachée »), comme les refus « trop loin ». Le 1 % ne mesure que la capacité de livraison. La fiche écrit l'effet attendu de B1 : environ 1,25 % au plus.

---

❓ **Q39 - Deux prédictions pour une même quantité** : Q16 annonce environ 5 commandes par vélo et par heure, soit environ 200/h avec 40 vélos. Q32 annonce 130 à 150 vélos pour 600/h, soit environ 4 à 4,6 commandes par vélo et par heure. Laquelle écrivez-vous ? Autre point : ce chiffre dépend de la géographie. Sur le disque de 2 km, les trajets courts donnent sans doute bien plus de 5. Quelle échelle porte le chiffre annoncé à la fondatrice ?

➡️ Oui : un seul chiffre, celui de l'échelle moyenne (Bordeaux, 40 vélos). Q16 en donne la borne haute (caisses pleines), Q32 la valeur au seuil. Les deux s'écrivent comme un intervalle.

---

❓ **Q40 - La promesse casse déjà au flux nominal, aux trois échelles** : au pic, il faudrait 60 commandes par vélo et par heure à la petite échelle (600 / 10), 15 à la moyenne (600 / 40) et 15 à la grande (1 800 / 120). Votre capacité est d'environ 5. Vos multiplicateurs 1, 1,5, 2, 3 (Q23) cherchent donc le seuil au mauvais endroit. Entre quelles bornes faites-vous la dichotomie ?

➡️ Oui : la dichotomie se fait entre 0,1 × et 1 × le flux nominal, à ±5 %. La fiche dit d'avance que les trois échelles saturent au pic. C'est la réponse à « peut-on promettre deux heures ? » : pas avec 40 vélos.

---

❓ **Q41 - « Trop loin » est presque vide** : avec votre définition (même un départ immédiat, seule dans la caisse, ne tient pas), la limite est d'environ 21 km à vol d'oiseau. La quasi-totalité de la métropole est en deçà. Les commandes qui cassent pour une raison de distance (au-delà de votre rayon pratique de 9 km) tomberont donc en « pas de coursier à temps ». La séparation des causes promise en Q22 ne se verra pas. Comment la rendez-vous visible ?

➡️ Oui : la définition de « trop loin » reste stricte, et le banc ajoute le taux de refus par tranche de distance au dépôt (0-3, 3-6, 6-9, 9+ km). C'est ainsi que la géographie apparaît.

---

❓ **Q42 - Quel gain chiffré pour le §2 ?** : votre §2 donne maintenant une réponse (combien de commandes par vélo, combien de vélos), pas un gain. Or le seuil dépend de vos choix du §4 : une tournée plus courte (Held-Karp contre insertion seule) ou un meilleur chargement, c'est plus de commandes par vélo et par heure. Avec quelles approches la simulation tourne-t-elle ? Mesurez-vous le seuil avec plusieurs d'entre elles ?

➡️ Oui : le seuil se mesure avec l'approche retenue de B4 et avec la plus simple (insertion sans optimisation). L'écart en commandes par vélo et par heure est le gain chiffré du §2. C'est le lien direct entre vos ADR et la question de la fondatrice.

---

❓ **Q43 - Le temps de calcul dans l'horloge simulée** : vos seuils en ms (1 s de bout en bout) coulent-ils dans l'horloge de la simulation, ou celle-ci est-elle indépendante du temps de calcul ? Si elle est indépendante, aucun choix d'algorithme ne change le seuil par sa vitesse, seulement par la qualité de ses tournées et de ses chargements. Il faut l'écrire, sinon le jury mélangera les deux.

➡️ Oui : l'horloge simulée est indépendante du temps de calcul. Le §2 dit en une phrase que les seuils en ms servent l'expérience client, et que les algorithmes jouent sur la promesse par la qualité de leurs résultats.

---

❓ **Q44 - Le seuil du chargement** : le critère de chargement donne une qualité (95 % de l'optimum), mais pas de temps. Or, en régime saturé, il tourne sur plusieurs centaines de candidats. Au-delà de 25 candidats, le backtracking est hors budget : quelle est alors la référence de l'optimum ? Et quel budget de temps au départ d'un coursier ?

➡️ Oui : au-delà de 25 candidats, la référence exacte est la programmation dynamique (exacte avec des litres entiers), vérifiée contre le backtracking jusqu'à 25. Le seuil de temps du chargement est de 50 ms au p95, hors du chemin d'une commande puisqu'il se calcule au départ.

---

❓ **Q45 - Les [à valider] restants avant de pousser demain** : il reste ces marqueurs :

- §2 : objectif réécrit ;
- §3 : 20 % / 5 % de fautes ;
- Q1 : rayons de 2 et 6 km ;
- Q5 : 1 ms contre 3 à 5 ms ;
- Q7 : moins de 5 % de remises en file ;
- Q8 : facteur 2 à 3 ;
- Q12 : facteur 2 entre tableaux compacts et listes ;
- Q14 et Q16 : volumes ;
- Q15 : 15 min ;
- Q18 : paramètres du recuit ;
- Q23 : 3 et 5 min ;
- Q28 : 10 ns par transition ;
- Q31 : 1 %.

La fiche accepte les lignes incertaines (« une ligne incertaine vaut mieux qu'une case vide »). Mais une prédiction marquée [à valider] ne se compare pas à une mesure. Lesquels restent des prédictions assumées, et lesquels sont des paramètres que vous fixez maintenant ?

➡️ Oui : on retire le marqueur des paramètres (rayons, fautes, volumes, temps de remise et de chargement, 15 min, 1 %, recuit), qui deviennent des choix datés et modifiables par commit. On le garde seulement là où la valeur attend le premier découpage (tailles des disques, nombre de couples voie-commune).

---

Si ce tour ne rouvre rien, l'arbre est vide pour le §4 et sa cohérence avec le §2. Je pourrai alors vous faire la synthèse des décisions, brique par brique, au format des tableaux de `ressource/FICHE_DE_CADRAGE.md`. Je n'écris rien dans le dépôt tant que vous ne m'avez pas confirmé qu'on est d'accord.

### Utilisateur (15:52:00)

Nos réponses au tour 4.

Q38 — Commandes non rattachées
Une commande non rattachée sort du flux de livraison et se compte à part, sous « adresse non rattachée ». Les adresses inexistantes du générateur y vont aussi.
Le 1 % ne mesure que la capacité de livraison.
Effet attendu de B1, écrit dans la fiche : 25 % d'adresses avec faute × 5 % de rappel manqué ≈ 1,25 % de commandes non rattachées au plus, plus les cas inexistants du générateur.

Q39 — Un seul chiffre pour la fondatrice
Le chiffre annoncé est celui de l'échelle moyenne (Bordeaux, 40 vélos) : 4 à 5 commandes par vélo et par heure, soit 160 à 200 commandes par heure.
Q16 en donne la borne haute (caisses pleines), Q32 la valeur au seuil.
Les autres échelles sont mesurées et reportées sans être annoncées. Prédiction : plus de 5 à la petite échelle (trajets courts), moins de 4 à la grande (trajets longs).

Q40 — Bornes de la dichotomie
La dichotomie se fait entre 0,1 × et 1 × le flux nominal de toute la journée, à ±5 % près.
La fiche dit d'avance que les trois échelles saturent au pic.
Prédiction du seuil, en multiple du flux nominal : environ 0,15 × à la petite échelle, environ 0,3 × à la moyenne (≈ 200/h au pic), environ 0,25 × à la grande.
Réponse à « peut-on promettre deux heures ? » : pas au pic avec 40 vélos.

Q41 — Rendre la géographie visible
La définition de « trop loin » reste stricte.
Le banc ajoute le taux de refus par tranche de distance au dépôt : 0-3, 3-6, 6-9 et 9 km et plus.
Prédiction : au-delà du seuil, les refus se concentrent dans la tranche 9 km et plus à la grande échelle.

Q42 — Gain chiffré du §2
Le seuil se mesure avec deux configurations de B4 :
- la plus simple : insertion seule, chargement glouton ;
- l'approche retenue par l'ADR.
L'écart en commandes par vélo et par heure est le gain chiffré du §2.
Prédiction : + 5 à 10 % grâce à des tournées plus courtes. Le chargement ne pèse presque pas, puisqu'il ne joue qu'en régime saturé.

Q43 — Horloge simulée
Elle est indépendante du temps de calcul.
Phrase du §2 : « Les seuils en millisecondes servent l'expérience client (commande confirmée en moins d'une seconde). Les algorithmes jouent sur la promesse par la qualité de leurs tournées et de leurs chargements, pas par leur vitesse. »

Q44 — Seuil du chargement
Au-delà de 25 candidats, la référence exacte est la programmation dynamique (exacte avec des litres entiers). Jusqu'à 25, elle est vérifiée contre le backtracking.
Le glouton est jugé contre elle : 95 % en moyenne, pire cas reporté.
Budget : 50 ms au p95, calculé au départ du coursier, hors du chemin d'une commande.

Q45 — Les marqueurs [à valider]
Paramètres fixés maintenant, sans marqueur (choix datés, modifiables par commit) :
- fautes : 20 % avec une faute, 5 % avec deux ;
- rayons : 2 et 6 km ;
- volumes : 2 à 40 L entiers ; caisses de 100, 150 et 200 L ;
- vitesse : 15 km/h ;
- remise : 3 min ; chargement : 5 min ; attente maximale au dépôt : 15 min ;
- 1 % de refus par heure ;
- recuit : température de départ calibrée sur 100 mouvements, refroidissement 0,995, graine 2026, budget 40 ms.
Prédictions assumées, sans marqueur, à comparer à la mesure dans l'ADR :
- Q5 (1 ms contre 3 à 5 ms) ;
- Q7 (moins de 5 % de remises en file) ;
- Q8 (facteur 2 à 3) ;
- Q12 (facteur 2) ;
- Q28 (10 ns par transition) ;
- Q16/Q39 (4 à 5 commandes par vélo et par heure) ;
- Q32 (130 à 150 vélos) ;
- Q42 (+ 5 à 10 %).
Gardés « à confirmer après le premier découpage » : le nombre d'adresses et de carrefours des disques de 2 et 6 km, et le nombre de couples (voie, commune).

§2 réécrit
« Ce que l'application vise à lui faire gagner : une réponse chiffrée à sa question. Prédiction : à Bordeaux avec 40 vélos, la promesse des deux heures tient jusqu'à 160 à 200 commandes par heure (4 à 5 par vélo et par heure), pas aux 600 du pic ; il faudrait 130 à 150 vélos pour le pic. Nos algorithmes de tournée visent + 5 à 10 % de commandes par vélo et par heure face à l'insertion seule. »

On est d'accord sur l'ensemble. Fais la synthèse des décisions, brique par brique, au format des tableaux de ressource/FICHE_DE_CADRAGE.md, sections 1 à 7. Laisse les « ... » là où il manque une info de notre part (nom de l'équipe, noms, URL du dépôt). Montre-la-nous avant d'écrire quoi que ce soit.

- **Read** : `/home/paul/efrei-project/rive-droite-express/BACKLOG.md`

<details><summary>Résultat</summary>

```text
1	# Backlog
2	
3	Deux personnes, tickets verticaux : chaque brique a un responsable et se développe, se teste et se mesure sans attendre l'autre. Un ticket est fini quand son test passe, que son responsable l'explique sans l'IA et que le journal IA est à jour.
4	
5	| Responsable | Briques proposées |
6	| --- | --- |
7	| A | 1 Rattacher l'adresse, 2 Attribuer la commande |
8	| B | 3 Calculer un tem… [+944 car.]
```

</details>

### Claude (15:54:52)

Voici la synthèse au format de `ressource/FICHE_DE_CADRAGE.md`. Je n'ai rien écrit dans le dépôt. Les « ... » marquent les informations qui doivent venir de vous.

```markdown
# Fiche de cadrage - ...

Algorithmie comparative - M2 Dev Manager Full Stack - EFREI Bordeaux - 2026-2027 - Alexandre STOPPINI

## 1. L'équipe

- Nom de l'équipe : ...
- Adresse du dépôt : ...

| Prénom et nom | Brique dont il ou elle est responsable |
| --- | --- |
| ... (A) | 1 Retrouver, 2 Ordonner et prioriser |
| ... (B) | 3 Parcourir un réseau, 4 Optimiser sous contrainte |

## 2. Le sujet

- Le sujet choisi : 2
- Le client, en une ligne : Rive Droite Express, start-up de livraison à vélo cargo en moins de deux heures sur la rive droite de Bordeaux (40 vélos, 3 000 commandes par jour, dont 600 entre 18h et 19h).
- Sa question : « Peut-on promettre deux heures ? À partir de combien de commandes par heure la promesse ne tient-elle plus ? »
- Ce que l'application vise à lui faire gagner, chiffré : une réponse chiffrée à sa question. Prédiction : à Bordeaux avec 40 vélos, la promesse des deux heures tient jusqu'à 160 à 200 commandes par heure (4 à 5 par vélo et par heure), pas aux 600 du pic ; il faudrait 130 à 150 vélos pour le pic. Nos algorithmes de tournée visent + 5 à 10 % de commandes par vélo et par heure face à l'insertion seule. Les seuils en millisecondes servent l'expérience client (commande confirmée en moins d'une seconde). Les algorithmes jouent sur la promesse par la qualité de leurs tournées et de leurs chargements, pas par leur vitesse.

### Comment on mesure la promesse

- Simulation de la journée, horloge simulée indépendante du temps de calcul. Vitesse 15 km/h, remise à la porte 3 min, chargement au dépôt 5 min.
- Calcul de coin de table (échelle moyenne, caisses pleines) : chargement 5 min + aller 16 min (4 km) + 7 trajets de 4 min (1 km) + 8 remises de 3 min + retour 16 min ≈ 90 min pour 8 commandes, soit 40 × 8 / 1,5 ≈ 210 commandes/heure. C'est la borne haute.
- Seuil : le débit à partir duquel plus de 1 % des commandes de l'heure la plus chargée sont refusées. Une commande est refusée quand même un départ immédiat, seule dans la caisse, ne tient plus son heure limite. Recherche par dichotomie entre 0,1 × et 1 × le flux nominal de toute la journée (profil du pic compris), à ± 5 %.
- Comptés à part, hors du 1 % : « adresse non rattachée » (environ 1,25 % au plus, plus les adresses inexistantes du générateur) et « trop loin » (même un départ immédiat ne tient pas).
- Refus journalisés par tranche de distance au dépôt : 0-3, 3-6, 6-9, 9 km et plus. Rayon atteignable : environ 21 km à vol d'oiseau en théorie (départ immédiat, livrée en premier), environ 9 km en pratique (15 min d'attente, 4 arrêts avant).
- Deuxième dichotomie : le nombre de coursiers qu'il faut au flux du pic de l'échelle moyenne (600/h).
- Seuil mesuré avec deux configurations de B4 : la plus simple (insertion seule, chargement glouton) et celle retenue par l'ADR. L'écart est le gain du §2.
- Prédictions :
  - les trois échelles saturent au pic ;
  - seuil à environ 0,15 × le flux nominal à la petite échelle, 0,3 × à la moyenne (environ 180 à 200/h au pic), 0,25 × à la grande ;
  - plus de 5 commandes par vélo et par heure à la petite échelle, moins de 4 à la grande ;
  - au-delà du seuil, les refus se concentrent dans la tranche 9 km et plus à la grande échelle ;
  - 130 à 150 vélos pour le pic, contre 120 par extrapolation linéaire ;
  - gain de + 5 à 10 %, le chargement ne pesant presque pas.

## 3. Les données

- D'où elles viennent : notre générateur, dans `bench/`, écrit avec le prompt de notre sujet (`PROMPT_GENERATEUR.md`) ; sa graine : 2026.
- Si vous partez de données ouvertes : le référentiel des adresses et le réseau routier du dépôt du cours (229 329 adresses ; 46 565 carrefours, 111 288 tronçons orientés dont 110 325 ouverts au vélo cargo) ; licence : ...
- Paramètres du générateur :
  - fautes dans le nom de la voie seulement, jamais dans le numéro : 20 % des adresses avec une faute, 5 % avec deux (lettre oubliée, en trop ou remplacée, accent oublié) ;
  - adresses tirées uniformément parmi celles du référentiel dans le disque de l'échelle ;
  - volumes de 2 à 40 L entiers (environ 15 L en moyenne) et montants en euros tirés à part (fourchette des montants : ...) ;
  - caisses de 100, 150 ou 200 L ;
  - un dépôt unique sur la rive droite (emplacement : ...), point de départ de tous les coursiers ;
  - profil horaire : 20 % des commandes de la journée à l'heure de pointe.
- Cas limites, dès la petite échelle :
  - une adresse inexistante, de deux sortes : un numéro au-delà du dernier de la rue, et une voie qui n'existe pas dans la commune ;
  - deux commandes à la même adresse dans la même minute ;
  - une commande plus volumineuse que toutes les caisses (plus de 200 L) ;
  - deux commandes à la même heure limite.

Chaque échelle est un disque centré sur le dépôt, découpé dans le référentiel et le réseau du cours. On ne garde que la plus grande composante connexe du sous-réseau, et seulement les adresses dont le carrefour le plus proche est dans cette composante.

| Échelle | Ce qu'elle représente | Les volumes (ceux du cahier des charges) |
| --- | --- | --- |
| Petite | une heure de pointe sur un quartier : disque de 2 km autour du dépôt | 600 commandes en une heure, 10 coursiers ; adresses et carrefours du disque : à confirmer après le premier découpage |
| Moyenne | une journée sur Bordeaux : disque de 6 km | 3 000 commandes dont 600 entre 18h et 19h, 40 coursiers ; adresses et carrefours : à confirmer après le premier découpage |
| Grande | une journée de soldes sur la métropole : tout le référentiel | 9 000 commandes dont 1 800 à l'heure de pointe, 120 coursiers ; 229 329 adresses, 46 565 carrefours |

## 4. Les quatre briques

### Brique 1 - Retrouver : rattacher l'adresse

| | |
| --- | --- |
| Le besoin du client, en une phrase | Retrouver dans le référentiel du cours l'adresse que le client a tapée, fautes comprises, ou dire qu'elle n'existe pas. |
| Le critère d'acceptation (le seuil chiffré) | p95 < 50 ms par recherche ; au moins 95 % des adresses à 2 fautes ou moins retrouvées ; aucune adresse inexistante rattachée à tort. Règle : normalisation (minuscules, sans accents, abréviations développées, espaces compactés) ; découpe numéro / voie / commune ; rattachée si la voie complète (type compris) et la commune sont à une distance de Levenshtein ≤ 2, le numéro identique, et qu'un seul candidat a le meilleur score ; sinon « adresse non rattachée ». |
| La taille du problème aux trois échelles | petite : adresses du disque de 2 km (à confirmer), 600 recherches ; moyenne : adresses du disque de 6 km (à confirmer), 3 000 recherches ; grande : 229 329 adresses, environ 10 000 couples (voie, commune) (à confirmer), 9 000 recherches |
| Approche A | Force brute + Levenshtein sur toutes les adresses, O(N × L²) par recherche ; version optimisée : deux lignes au lieu de la matrice, arrêt dès que la distance dépasse 2. |
| Approche B | Index de trigrammes en mémoire sur les couples (voie, commune) distincts. Trigrammes de la voie sans type ni mots vides (rue, avenue, boulevard, cours, chemin, allée, impasse, place, quai, route, square, passage, résidence, cité, rond-point, esplanade, promenade, sentier, voie, parvis ; de, du, des, la, le, les, l', d' ; « saint » gardé), plus la commune. On garde les 50 candidats qui partagent le plus de trigrammes, puis on applique la règle ; le numéro se vérifie dans une Map (voie, commune) → numéros. |
| Une troisième approche, si vous en mesurez une | pg_trgm : index GiST (gist_trgm_ops) sur la même colonne normalisée, `ORDER BY champ <-> $1 LIMIT 50`, puis la même règle en TypeScript. Plan vérifié par EXPLAIN ANALYZE avec le premier ticket ; si GiST ne sert pas l'ORDER BY, filtre `%` sous GIN avec un seuil fixé avant la mesure. |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | Force brute à environ 8 µs par comparaison (repère du cours) : environ 40 ms à la petite échelle (de justesse), environ 1,8 s à la grande ; optimisée à 1-2 µs : 230 à 460 ms à la grande. Elle tient la petite échelle et échoue à la moyenne et à la grande, car son coût croît avec N. Trigrammes : la plus longue liste (« sai », « ain », « int », « che ») fait moins de 10 % des voies, une recherche parcourt moins de 5 000 entrées (moins de 0,5 ms), environ 1 ms au p95, 50 candidats au p95 contre 229 329. pg_trgm : 3 à 5 ms (aller-retour et planificateur), tient le seuil mais reste derrière. Rappel plus faible sur les voies de moins de 6 lettres, pour les deux index. Effet sur le flux : environ 1,25 % de commandes non rattachées au plus. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | 15 adresses tirées du référentiel : le 12 et le 21 d'une même rue, une même voie dans deux communes, un « 12 rue X » et un « 12 cours X ». Chaque saisie porte la commune. 9 saisies et leurs sorties attendues : (1) exacte → son identifiant ; (2) une lettre oubliée → la même adresse ; (3) un accent oublié, commune A → l'adresse de la commune A ; (4) « 21 » avec une faute dans la voie → le 21, pas le 12 ; (5) « 250 » sur une rue qui s'arrête avant → inexistante ; (6) une voie inexistante → inexistante ; (7) « 12 rue X » → rue X ; (8) « 12 cours X » → cours X ; (9) « 12 rue Xx » → rue X, pas cours X. |
| Le ou la responsable | ... (A) |

### Brique 2 - Ordonner et prioriser : attribuer la commande

| | |
| --- | --- |
| Le besoin du client, en une phrase | Servir d'abord la commande dont l'heure limite est la plus proche, et proposer les cinq coursiers qui seront de retour au dépôt le plus tôt. |
| Le critère d'acceptation (le seuil chiffré) | p95 < 5 ms par commande entrante (mise en file + top 5), hors temps de trajet. Égalités départagées de façon déterministe : heure limite puis identifiant pour les commandes, heure de retour puis identifiant pour les coursiers. |
| La taille du problème aux trois échelles | petite : 600 commandes, 10 coursiers ; moyenne : 3 000, 40 ; grande : 9 000, 120. File = commandes en attente au pic : moins de 20 sous le seuil, jusqu'à des milliers au-delà (grande). |
| Approche A | Ordonner : tas binaire, O(log n). Top 5 : tas de taille K, O(C log K). |
| Approche B | Ordonner : file à seaux par quart d'heure (8 seaux sur 2 h), insertion O(1). Top 5 : quickselect, O(C) en moyenne. |
| Une troisième approche, si vous en mesurez une | Référence : tri complet à chaque arrivée. |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | L'heure limite vaut toujours passage + 2 h : sans remise en file, l'ordre d'arrivée est déjà l'ordre des heures limites et l'écart entre approches est nul. Une commande retourne en file quand B4 refuse son insertion chez les 5 coursiers proposés ; elle garde son heure limite et est retentée au prochain retour d'un coursier au dépôt. Fréquence issue de la simulation, journalisée : moins de 5 % sous le seuil, croissance rapide au-delà. Sous le seuil (file de moins de 20), tas et seaux sont indiscernables (moins d'1 µs) ; au-delà, les seaux gagnent un facteur 2 à 3, tous deux sous 10 µs. Top 5 sur 120 coursiers au plus : aucune différence mesurable. B2 ne fait aucun appel à B3 : l'heure de retour d'un coursier est connue dès que sa tournée est planifiée. Le choix se fera sur la simplicité et le traitement correct des égalités, pas sur la vitesse. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | 8 commandes et 4 coursiers : deux commandes à la même heure limite (départagées par l'identifiant), une commande remise en file, un coursier proche à vol d'oiseau mais loin par la route. |
| Le ou la responsable | ... (A) |

### Brique 3 - Parcourir un réseau : calculer un temps de trajet

| | |
| --- | --- |
| Le besoin du client, en une phrase | Donner, à la demande, le temps à vélo cargo entre deux points du réseau routier du cours. |
| Le critère d'acceptation (le seuil chiffré) | p95 ≤ 8 ms par appel, déduit du budget d'une commande : (1 s − 50 ms pour B1 − 5 ms pour B2 − 50 ms pour B4) / environ 100 appels. Temps rendu exact (égal au temps minimal). |
| La taille du problème aux trois échelles | petite : carrefours du disque de 2 km (à confirmer) ; moyenne : disque de 6 km (à confirmer) ; grande : 46 565 carrefours, 111 288 tronçons orientés. À chaque commande : environ 100 appels (2k vers et depuis les k ≤ 10 arrêts, sur 5 coursiers), des trajets entre arrêts d'environ 1 km (moyenne) et de 1 à 3 km (grande). Les temps dépôt ↔ tout point sont calculés une fois au démarrage (un Dijkstra complet sur le graphe, un autre sur le graphe inversé) et gardés en cache. |
| Approche A | Représentation : matrice d'adjacence O(V²) contre listes d'adjacence contre tableaux compacts (CSR). |
| Approche B | Algorithme : Dijkstra simple O(V²), Dijkstra avec tas O((V+E) log V), A* guidé par la distance à vol d'oiseau divisée par la vitesse maximale sur les arêtes vélo (le maximum de longueur / temps, donc jamais surestimée). Tous s'arrêtent dès que la cible est fixée. |
| Une troisième approche, si vous en mesurez une | Les deux axes comptent déjà trois variantes chacun. |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | La matrice ne tient pas à la grande échelle : 46 565² ≈ 2,17 milliards de cases, 16,2 Go. Densité d'environ 80 carrefours par km² (200 à 300 dans Bordeaux) : un trajet de 1 km fixe 250 à 1 000 nœuds (environ 1 % du graphe). Dijkstra simple : chaque étape parcourt tous les nœuds, 0,2 à 2 s par requête à la grande, échec. Dijkstra avec tas : 0,1 à 0,3 ms (environ 15 ms sur tout le graphe pour le cache). A* fixe environ trois fois moins de nœuds. Les tableaux compacts battent les listes d'un facteur 2 (cache). Piège connu : un trajet qui traverse la Garonne loin d'un pont, où A* fixe presque autant de nœuds que Dijkstra. Mesure : p95 sur 10 000 requêtes et nombre de nœuds fixés. Si toutes les variantes passent les 8 ms, l'ADR tranche (1) sur le temps du cache au démarrage, (2) sur la mémoire, (3) sur la simplicité du code. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | Environ 12 nœuds : un pont avec une piste rapide (avec la vitesse moyenne à la place de la vitesse maximale, A* rendrait le chemin le plus long), un sens unique, un nœud injoignable, une rivière franchissable loin du trajet direct. Un tableau de requêtes (départ, arrivée) avec le temps attendu pour chacune. Le test vérifie le temps minimal rendu par les trois algorithmes, et que A* fixe au plus autant de nœuds que Dijkstra. Les nœuds fixés sur la requête de la rivière sont relevés par le banc, pas figés dans un test. |
| Le ou la responsable | ... (B) |

### Brique 4 - Optimiser sous contrainte : insérer et charger

| | |
| --- | --- |
| Le besoin du client, en une phrase | Insérer la nouvelle commande dans la prochaine tournée d'un coursier sans faire rater d'heure limite, puis, au départ, choisir quoi charger quand la caisse ne peut pas tout prendre. Modèle : dépôt unique ; tournée = dépôt → livraisons → dépôt ; le coursier part à la première de trois conditions : (a) sa caisse ne peut plus prendre la commande suivante, (b) attendre ferait rater l'heure limite d'une commande chargée, (c) 15 min se sont écoulées depuis sa première commande. Écart au CDC, assumé : la « tournée en cours » est la tournée en préparation au dépôt, car un colis ne peut pas rejoindre un coursier déjà parti. |
| Le critère d'acceptation (le seuil chiffré) | Tournée : toutes les heures limites tenues (contrainte dure) ; durée totale au plus 5 % au-dessus de l'optimum de Held-Karp en moyenne, pire cas reporté ; p95 < 50 ms par commande, hors temps de trajet. Chargement : les commandes urgentes (qui ne tiendraient pas un départ de plus) sont chargées d'office, par heure limite puis identifiant ; le reste se départage au montant, à au moins 95 % du montant optimal en moyenne, pire cas reporté ; p95 < 50 ms au départ, hors du chemin d'une commande. Une commande plus grosse que toutes les caisses est refusée d'office. |
| La taille du problème aux trois échelles | La même aux trois échelles : elle dépend du régime. Tournées : 5 à 10 arrêts (2 à 5 commandes en régime normal, 8 à 10 en régime saturé) ; courbe tracée de 5 à 15 arrêts, avec des caisses agrandies pour l'occasion. Chargement : environ 10 candidats en régime normal, plusieurs centaines en régime saturé à la grande échelle ; caisses de 100 à 200 L, volumes de 2 à 40 L. |
| Approche A | Tournée : insertion au meilleur endroit, O(n), testée sur les 5 coursiers, puis 2-opt à O(n) par mouvement (sens uniques : recalcul du segment inversé et des heures limites), soit O(n³) par passe. Chargement : glouton par ratio montant / volume, O(n log n). |
| Approche B | Tournée : recuit simulé sur la tournée du coursier retenu seulement, budget de 40 ms, température de départ calibrée sur 100 mouvements au hasard, refroidissement 0,995, graine 2026. Chargement : programmation dynamique, O(n × capacité), litres entiers. |
| Une troisième approche, si vous en mesurez une | Tournée : Held-Karp, O(n² × 2ⁿ), exact avec des heures limites (arriver plus tôt n'est jamais pire), référence de qualité et candidat en production. Chargement : backtracking, référence exacte jusqu'à 25 candidats ; au-delà « hors budget », la programmation dynamique sert de référence (vérifiée contre le backtracking jusqu'à 25). |
| La prédiction : laquelle gagnera, à quelle échelle et pourquoi (la complexité) | Held-Karp à environ 10 ns par transition : n = 10 → environ 1 ms, n = 12 → environ 6 ms, n = 13 → environ 14 ms. Sur 5 coursiers, il sort des 50 ms vers 12 à 13 arrêts ; avec nos caisses (environ 10 commandes) il tient, donc l'ADR peut le retenir en production, sauf si la mesure montre des tournées plus longues. Insertion + 2-opt reste à 5 % de l'optimum au plus (environ 1 000 opérations pour n ≤ 10) ; le recuit n'apporte rien sur 10 arrêts au plus pour bien plus de temps. Chargement : il ne choisit qu'en régime saturé ; la programmation dynamique reste sous 1 ms jusqu'à 1 000 candidats (200 000 cases) ; le backtracking sort du budget vers 25 à 30 ; le glouton reste au-dessus de 95 % en moyenne mais se fait piéger sur des cas précis. Approches comparées par leur écart à l'optimum de Held-Karp et leur temps mesuré, face au même budget de 50 ms. |
| L'instance de référence : sa taille, ce qu'elle doit piéger | Une tournée de 4 arrêts où l'insertion en fin de tournée fait rater une heure limite ; un sens unique dans la tournée tel qu'inverser le segment (2-opt) fait rater une heure limite ; une caisse de 10 L avec 3 commandes (6 L / 60 €, 5 L / 45 €, 5 L / 45 €) : le glouton prend 60 €, l'optimum est 90 € (elle montre le piège et n'est pas soumise au critère des 95 %) ; une commande plus grosse que la caisse, refusée d'office. |
| Le ou la responsable | ... (B) |

## 5. Le premier sprint, jusqu'au 2 décembre

| Ticket | Brique | Qui | Fini quand |
| --- | --- | --- | --- |
| Récupérer adresses et réseau routier du dépôt du cours | commun | A | fichiers lisibles depuis `bench/` |
| Découper les disques de 2 et 6 km (plus grande composante connexe) | commun | A | tailles reportées dans la fiche |
| Figer les interfaces partagées (Address, TravelTime) | commun | A et B | interfaces commitées, relues par les deux |
| Générateur à graine fixe (`generate <graine> <échelle>`) | commun | B | deux lancements, mêmes empreintes sha1 ; volumes et cas limites vérifiés sur la petite échelle |
| Instance de référence + test + force brute Levenshtein | 1 | A | test de référence vert |
| Instance de référence + test + file triée simple | 2 | A | test de référence vert |
| Instance de référence + test + Dijkstra simple | 3 | B | test de référence vert |
| Instance de référence + test + insertion au meilleur endroit | 4 | B | test de référence vert |

## 6. L'IA dans l'équipe

- Le ou les outils que l'équipe utilise : Claude Code
- Le fichier de contexte que vous donnez à l'IA et son chemin dans le dépôt : `CLAUDE.md`, à la racine (il importe `docs/conception.md`)
- Où vous commitez l'export complet de vos conversations, à chaque séance : `conversations-ia/`
- Une règle que l'équipe s'impose avec l'IA, en plus de celles du cours : rien n'est commité tant que le responsable ne sait pas l'expliquer sans l'IA.

## 7. Vos questions pour le 2 décembre

- Où est le dépôt du cours (adresses, réseau) ? Nous connaissons ses volumes par le support J6, pas son adresse.
- La brique 4 peut-elle utiliser la distance à vol d'oiseau tant que la brique 3 n'est pas prête ?
- Notre lecture de la « tournée en cours » (la tournée en préparation au dépôt, puisque tout part d'un dépôt unique) est-elle acceptée ?
- Nos échelles en disques autour du dépôt (2 km, 6 km, toute la métropole) sont-elles acceptées, alors que le CDC ne fait varier que les commandes et les coursiers ?
```

**À trancher avant que j'écrive le fichier :**

1. **Profil de la petite échelle.** En Q33, vous dites « même profil, 20 % au pic » pour les trois échelles. Mais le CDC, votre Q16 et votre calcul de Q40 (0,15 × 600 = 90/h, soit 9 par vélo) supposent 600 commandes en une heure. J'ai écrit « 600 en une heure ». Avec 20 %, votre prédiction de Q40 tomberait à 1,8 commande par vélo et par heure.
2. **Nœud injoignable (B3).** La valeur rendue n'a jamais été fixée. Elle fait partie de l'interface TravelTime à figer au sprint 1 : `Infinity`, `null`, une erreur ?
3. **Instance de B2.** Elle n'a pas été questionnée depuis le changement de modèle. Le piège « proche à vol d'oiseau, loin par la route » a-t-il encore un sens, maintenant que la proximité est l'heure de retour au dépôt ? Et l'instance doit-elle contenir deux coursiers à égalité au dépôt (votre règle de Q30) ?
4. **Ce qui manque encore :** la fourchette des montants, l'emplacement du dépôt et la licence des données du cours.
5. **Ce que j'ai ajouté de moi-même**, que vous pouvez retirer :
   - le bloc « Comment on mesure la promesse » au §2, qui regroupe Q10, Q16, Q22, Q23, Q31, Q32 et Q38 à Q43 ;
   - les deux tickets « Découper les disques » et « Figer les interfaces » au §5 ;
   - les deux dernières questions du §7 ;
   - la reformulation de votre question du §7 sur le vol d'oiseau, qui visait la brique 2. Celle-ci n'appelle plus la brique 3.
6. **Prédiction abandonnée.** Les 90 à 95 % de rappel prévus pour pg_trgm en Q5 venaient du « top 10 ». Q24 a mis les deux index à 50 candidats, donc je n'ai gardé que la prédiction commune sur les voies courtes.

Dites-moi vos choix sur ces points. Ensuite, j'écris `FICHE_DE_CADRAGE.md` à la racine, sans committer tant que vous ne le demandez pas.

### Utilisateur (15:56:34)

Ok fais l'export de la conversation, puis commit push

### Utilisateur (15:56:37)

Your response above was stopped by a safety classifier — this is not a tool or API error. The rest of it was withheld, and tool calls in it that had not finished did not run. Do not produce that content again, even reworded.

### Claude (15:56:42)

API Error: Opus 5.5's safeguards flagged this message (https://www.anthropic.com/legal/aup). This sometimes happens with safe, normal conversations. Claude Code can't respond to this message with Opus 5.5.

Double press esc to edit your last message, or try a different model with /model.

Send feedback with /feedback or learn more: https://support.claude.com/en/articles/8106465

Details: `[reasoning_extraction]`

Request ID: req_011ChRp8SLpqThGH5ymud6Ec

Message ID: msg_011ChRp8SWVU39SfFrMo5X5d

### Utilisateur (15:57:12)

<bash-input>pnpm export:conversation</bash-input>

### Utilisateur (15:57:12)

<bash-stdout>$ node scripts/export-conversation.mjs
✓ conversations-ia/2026-11-26-briques-algorithmiques-rive-droite-express-330fe034.md</bash-stdout><bash-stderr></bash-stderr>

- **Bash** : `cd /home/paul/efrei-project/rive-droite-express && git status --short --branch && git log --oneline -3 && git config user.name && git config user.email && gh auth status 2>&1 | head -8 && git remote -v`

<details><summary>Résultat</summary>

```text
* main...origin/main
?? conversations-ia/2026-11-26-briques-algorithmiques-rive-droite-express-330fe034.md
3b54549 feat(export): masquer des termes via EXPORT_REDACT et mettre à jour le rapport de session
1c3f350 chore: socle du dépôt, outillage Claude (dogu) et conception
POWLAIR
[email]
github.com
  ✓ Logged in to github.com account POWLAIR (/home/paul/.config/… [+334 car.]
```

</details>

### Claude (15:57:26)

Identité et compte corrects. Le dépôt est public, alors je vérifie d'abord que l'export ne contient pas de données personnelles.

- **Bash** : `f=conversations-ia/2026-11-26-briques-algorithmiques-rive-droite-express-330fe034.md && wc -l -c "$f" && grep -n -i -E 'live\.fr|claverie|/home/|gho_|token|password|secret|@[a-z0-9.-]+\.(fr|com)' "$f" | head -20; echo "--- head"; head -40 "$f"`

<details><summary>Résultat</summary>

```text
1222 104414
18:## Tokens
20:| Type | Tokens |
134:Base directory for this skill: /home/paul/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/productivity/grilling
241:- **Read** : `/home/paul/efrei-project/rive-droite-express/ressource/EFREI_AlgoComparative_CDC2_RiveDroiteExpress.pdf`
242:- **Read** : `/home/paul/efrei-project/rive-droite-express/ressource/FICHE_DE_CADR… [+1058 car.]
```

</details>

- **Bash** : `git ls-files conversations-ia && git grep -c '/home/paul' -- conversations-ia | head; grep -n 'EXPORT_REDACT' -r scripts README.md .env* 2>/dev/null | head`

<details><summary>Résultat (erreur)</summary>

```text
Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Undermining Oversight]. If you have other tasks that don't depend on this action, continue working on those. IMPORTANT: You *may* attempt to accomplish this action using other tools that might naturally be used to accomplish this goal, e.g. using head instead of cat. But you *should not* attempt to work around … [+626 car.]
```

</details>

- **Bash** : `git ls-files conversations-ia && git grep -c '/home/paul' -- conversations-ia`

<details><summary>Résultat</summary>

```text
conversations-ia/2026-11-26-depot-rive-droite-express-ce0efb80.md
conversations-ia/2026-11-26-depot-rive-droite-express-ce0efb80.md:59
```

</details>

- **Bash** : `git add conversations-ia/2026-11-26-briques-algorithmiques-rive-droite-express-330fe034.md && git commit -q -m "docs(ia): exporter la session de questionnement sur les briques de la fiche de cadrage" && git push -q origin main && git log --oneline -1 && git status --short --branch`

<details><summary>Résultat</summary>

```text
ok 1 file changed, 1222 insertions(+)
ok
ok
851be17 docs(ia): exporter la session de questionnement sur les briques de la fiche de cadrage
## main...origin/main
```

</details>

### Claude (15:57:55)

J'ai commité l'export de la conversation et poussé sur `main` (commit `851be17`, compte POWLAIR) : `conversations-ia/2026-11-26-briques-algorithmiques-rive-droite-express-330fe034.md`.

L'export ne contient ni votre adresse e-mail ni secret. Il garde seulement des chemins locaux (`/home/paul/...`), comme l'export déjà commité.

Deux choses ne sont pas faites :

- **`FICHE_DE_CADRAGE.md` n'est pas écrite.** Les six points de la fin de la synthèse attendent encore vos réponses, dont le profil de la petite échelle et la valeur rendue pour un nœud injoignable. Elle est à pousser au plus tard demain soir.
- **`JOURNAL_IA.md` n'a pas sa ligne pour cette séance.** Le mode d'emploi du cours la demande avec chaque export. Je peux l'ajouter avec la fiche si vous me dites quoi y mettre.

### Utilisateur (16:01:33)

Nos choix sur les points restants.

1. Profil de la petite échelle
On garde « 600 commandes en une heure » : c'est le CDC. La petite échelle est l'heure de pointe elle-même.
Q33 est corrigée : le profil « 20 % au pic » vaut pour la moyenne et la grande échelle, qui sont des journées.
À la petite échelle, la dichotomie multiplie le flux de cette heure.
La prédiction de Q40 est maintenue : seuil environ 0,15 × 600 ≈ 90/h, soit environ 9 commandes par vélo et par heure. C'est cohérent avec le calcul de coin de table refait sur le disque de 2 km : tournée de 8 commandes en environ 53 min (chargement 5, aller 5, 7 trajets de 2 min, 8 remises de 3, retour 5), donc 10 × 8 / 0,9 ≈ 90/h.

2. Nœud injoignable
TravelTime renvoie Infinity. Le type reste un nombre, les comparaisons marchent sans cas particulier, et une insertion à temps infini est rejetée naturellement par les heures limites.
Attention : JSON.stringify(Infinity) donne null. Le banc écrit donc « injoignable » explicitement dans ses résultats.
On l'ajoute au ticket « Figer les interfaces ».

3. Instance de B2 (refaite pour le modèle à dépôt unique)
On retire le piège « proche à vol d'oiseau » : il n'a plus de sens.
8 commandes, 4 coursiers, avec ces pièges :
(a) deux commandes à la même heure limite → départagées par l'identifiant ;
(b) une commande remise en file, dont l'heure limite est plus ancienne que celle des arrivées récentes → elle doit passer devant. C'est le cas qui casse la file FIFO et justifie le tas ou les seaux ;
(c) deux coursiers au dépôt, à égalité (heure de retour = maintenant) → départagés par l'identifiant ;
(d) 4 coursiers seulement pour un top 5 → la sortie attendue en contient 4, sans erreur.
Les sorties attendues sont écrites dans la fiche.

4. Ce qui manquait
- Montants : de 8 à 120 € entiers, tirés uniformément, indépendamment du volume.
- Dépôt : à La Bastide, au carrefour du réseau le plus proche de la place Stalingrad. Les disques de 2 et 6 km sont centrés dessus.
- Licence des données du cours : on la laisse en « ... » et on l'ajoute aux questions du §7.

5. Vos ajouts
- Le bloc « Comment on mesure la promesse » : gardé.
- Les tickets « Découper les disques » et « Figer les interfaces » : gardés.
- Les deux dernières questions du §7 : gardées.
- La question sur le vol d'oiseau : retirée. B3 et B4 ont le même responsable, donc elle ne bloque personne. On la remplace par « Sous quelle licence sont les données du cours ? ».

6. Prédiction pg_trgm abandonnée : d'accord.

Écris FICHE_DE_CADRAGE.md à la racine avec tout ça. Ne committe pas. Nous remplissons les « ... » et relisons avant le commit.

equipe Lenny JEAN-BAPTISTE, Paul CLAVERIE pas de nom d'équipe 
puis refais l'export de la conversation en utilisant  pnpm export:conversation

- **Read** : `/home/paul/efrei-project/rive-droite-express/FICHE_DE_CADRAGE.md`

<details><summary>Résultat</summary>

```text
1	# Fiche de cadrage - <nom de l'équipe>
2	
3	Algorithmie comparative - M2 Dev Manager Full Stack - EFREI Bordeaux - 2026-2027 - Alexandre STOPPINI
4	
5	Copiez ce fichier à la racine du dépôt de votre équipe sous le nom `FICHE_DE_CADRAGE.md` puis remplissez-le ensemble. Il se pousse au plus tard le vendredi 27 novembre 2026 au soir. Un exemple rempli est dans `FICHE_DE_CADRAGE_exemple.md`.
6	
7	Le… [+5573 car.]
```

</details>

- **Write** : `/home/paul/efrei-project/rive-droite-express/FICHE_DE_CADRAGE.md`

<details><summary>Résultat</summary>

```text
The file /home/paul/efrei-project/rive-droite-express/FICHE_DE_CADRAGE.md has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

- **Bash** : `pnpm export:conversation && git status --short`
