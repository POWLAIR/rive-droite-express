# rive droite express cadrage

Rapport d'usage généré depuis le transcript de session `6c804345-2f2e-408c-818e-bc1d12acbc2b`.

## Résumé

| | |
| --- | --- |
| Début | 2026-12-02T10:31:40.707Z |
| Fin | 2026-12-02T11:03:04.238Z |
| Durée | 31 min 24 s |
| Modèle(s) | claude-opus-5-5 |
| Version Claude Code | 2.1.332 |
| Messages utilisateur | 6 |
| Appels au modèle | 28 |
| Appels d'outils | 28 |

## Tokens

| Type | Tokens |
| --- | ---: |
| Entrée (hors cache) | 59 |
| Écriture du cache | 129 590 |
| Lecture du cache | 3 069 149 |
| Sortie | 53 139 |
| dont réflexion | 23 308 |
| **Total** | **3 251 937** |

La lecture du cache est comptée à chaque appel : le total dépasse donc largement la taille de la conversation.

## Outils utilisés

| Outil | Appels | Erreurs |
| --- | ---: | ---: |
| `Bash` | 15 | 0 |
| `Write` | 5 | 0 |
| `Read` | 3 | 0 |
| `Skill` | 3 | 0 |
| `Agent` | 1 | 0 |
| `Edit` | 1 | 0 |

## Fichiers écrits ou modifiés

- `BACKLOG.md`
- `CLAUDE.md`
- `GLOSSARY.md`
- `JOURNAL_IA.md`
- `README.md`
- `docs/conception.md`

## Conversation

### Claude (10:32:28)

No response requested.

### Utilisateur (10:47:31)

# Mission : finir la mise en place du projet, jusqu'à avant l'écriture des tickets

Contexte : projet Rive Droite Express (sujet 2, algorithmie comparative EFREI). La phase 1 est faite et poussée : socle, outillage, fiche de cadrage. Mais la fiche de cadrage (`FICHE_DE_CADRAGE.md`) a précisé beaucoup de choses que le reste du dépôt n'a pas suivies. Le but de cette session est de remettre tout le dépôt en phase avec la fiche et de figer les interfaces partagées. Ensuite, on lancera les skills mattpocock (`to-spec`, puis les tickets par brique) sur une base propre.

**La fiche de cadrage fait foi.** En cas de contradiction entre la fiche et un autre fichier, c'est l'autre fichier qu'on corrige. Si la fiche elle-même est ambiguë ou incomplète, demande-moi : les choix sont ceux de l'équipe, pas les tiens.

## Étape 0 : lire avant d'agir
Lis en entier : `FICHE_DE_CADRAGE.md`, `docs/conception.md`, `CLAUDE.md`, `BACKLOG.md`, `GLOSSARY.md`, `JOURNAL_IA.md`, `README.md`, `src/types.ts`, `adr/`, `docs/decisions/`, `package.json`. Puis montre-moi la liste des écarts trouvés avant de modifier quoi que ce soit. J'en connais déjà au moins ceux-ci :

1. `docs/conception.md` :
   - brique 2 : elle parle des « cinq coursiers les plus proches », la fiche des cinq « de retour au dépôt le plus tôt » ;
   - brique 4 : il manque Held-Karp (référence de tournée) et le backtracking (référence de chargement), ainsi que le modèle de départ du coursier (3 conditions) et l'écart assumé sur la « tournée en cours » ;
   - il manque le dépôt unique à La Bastide (place Stalingrad) et les échelles en disques (2 km, 6 km, toute la métropole, plus grande composante connexe) ;
   - il manque la méthode de mesure du seuil (horloge simulée, dichotomie, 1 % de refus, tranches de distance) ;
   - la commande est écrite `générer` au lieu de `generate` ;
   - les seuils chiffrés de chaque brique ne sont pas repris (p95 50 / 5 / 8 / 50 ms) ;
   - la section « Outillage Claude » est encore « à compléter ».
2. `GLOSSARY.md` : la « tournée en cours » est fausse (pour nous, c'est la tournée en préparation au dépôt). Il manque des termes : dépôt, seuil, refus, adresse non rattachée, « trop loin », commande urgente, régime saturé, remise en file, nœuds fixés, flux nominal. Utilise le skill `mattpocock-skills:domain-modeling` pour ce travail.
3. `BACKLOG.md` : il dit encore « A / B » au lieu de Lenny (briques 1 et 2) et Paul (briques 3 et 4). Il lui manque les tickets « découper les disques » et « figer les interfaces ». Ne réécris pas encore les tickets en détail, c'est l'étape suivante : aligne seulement le sprint 1 sur la fiche §5.
4. `CLAUDE.md` : les sections Structure, Commandes et Règles non négociables sont encore des gabarits `<...>`.
   - Règles à proposer, tirées de la fiche : graine 2026, `Infinity` pour un point injoignable, égalités départagées par l'identifiant, heures limites comme contrainte dure, prédiction écrite avant toute mesure, rien de commité qu'un responsable ne sait pas expliquer sans l'IA.
   - Mets aussi à jour la phase en cours.
5. ADR : il y a deux emplacements, `adr/` (imposé par le cours) et `docs/decisions/ADR-000-template.md`. Propose de n'en garder qu'un : `adr/`, avec le gabarit dedans.
6. `JOURNAL_IA.md` : la section socle est faite de « ... ». Propose un brouillon, que je corrigerai.
7. `README.md` : il doit être cohérent avec tout ce qui précède (commandes, dépôt unique, échelles).

## Étape 1 : figer les interfaces partagées (`src/types.ts`)
C'est le ticket « Figer les interfaces partagées » de la fiche. Utilise le skill `mattpocock-skills:codebase-design` : je veux des modules profonds, une interface par brique sur laquelle chaque approche se branche, et des seams testables.

Points à couvrir :
- types de domaine :
  - `Address` du référentiel : identifiant, numéro, voie, commune, nœud du réseau le plus proche ;
  - `Order` : il lui faut le nœud ou l'adresse de livraison résolue ;
  - `Courier` : `startNode` est à retirer puisque tout part d'un dépôt unique ;
  - `Depot`, une tournée, un résultat de rattachement (rattachée / non rattachée) ;
- une interface par brique :
  - brique 1 : rattacher une saisie ;
  - brique 2 : file par heure limite et top 5 des coursiers par heure de retour ;
  - brique 3 : `TravelTime` (temps entre deux nœuds, `Infinity` si injoignable), qui doit pouvoir exposer le nombre de nœuds fixés pour le banc ;
  - brique 4 : insertion dans une tournée et choix du chargement ;
- des instrumentations pour le banc : compteurs, sans polluer l'API.

Propose-moi ces interfaces, en code et avec une justification courte pour chaque, **avant de les écrire**. Lenny doit pouvoir les relire : pas de sur-ingénierie, rien qui ne serve pas une brique de la fiche. Si tu hésites sur un choix, pose-moi la question. Tu peux utiliser `mattpocock-skills:grilling` pour challenger mes réponses.

## Étape 2 : données du cours
La question « où est le dépôt du cours (adresses, réseau) ? » est encore ouverte. Demande-moi si j'ai eu la réponse en séance.
- **Si oui :** prévois l'emplacement des données (hors du dépôt ou dans `data/` ignoré par git, à trancher avec moi), et note leur licence dans la fiche et la conception.
- **Si non :** laisse la question ouverte dans la conception et le risque dans le tableau des risques, sans rien inventer.

## Étape 3 : vérification
- Lance `pnpm check` et donne-moi le vrai code retour (skill `verifier`).
- Puis lance le skill `sync-docs` pour un dernier passage de cohérence sur toute la doc.

## Contraintes
- Code et identifiants en anglais ; doc en français, phrases courtes.
- **Ne committe pas sans me le demander.** Quand je le demanderai, ce sera sur une branche `chore/<slug>` avec l'identité POWLAIR (vérifie `git config user.email` et `gh auth status`), en Conventional Commits en français, sans mention d'IA.
- N'écris aucun ticket, aucune issue GitHub, aucune spec : on fera ça ensuite avec `to-spec`.
- Ne touche pas au contenu de `ressource/` : c'est le matériel du cours.

## Fin de session
Termine par :
- un récapitulatif des fichiers modifiés et des décisions que j'ai prises ;
- la liste des questions encore ouvertes ;
- une phrase qui confirme que le dépôt est prêt pour `to-spec`, ou qui dit ce qui manque encore.

- **Bash** : `git ls-files | grep -v '^conversations-ia/' | head -100 && echo --- && ls -la && ls adr docs docs/decisions src bench tests 2>&1`

<details><summary>Résultat</summary>

```text
.claude/dogu.lock.json
.claude/hooks/format.mjs
.claude/hooks/garde_secrets.py
.claude/rules/git-commits.md
.claude/settings.json
.claude/skills/docker-compose/SKILL.md
.claude/skills/revue/SKILL.md
.claude/skills/sync-docs/SKILL.md
.claude/skills/verifier/SKILL.md
.cursor/rules/ironbee-devtools-use.mdc
.gitignore
BACKLOG.md
CLAUDE.md
FICHE_DE_CADRAGE.md
GLOSSARY.md
JOURNAL_IA.md
README.md
adr/000… [+1577 car.]
```

</details>

- **Read** : `/home/paul/efrei-project/rive-droite-express/FICHE_DE_CADRAGE.md`

<details><summary>Résultat</summary>

```text
1	# Fiche de cadrage - Lenny JEAN-BAPTISTE et Paul CLAVERIE
2	
3	Algorithmie comparative - M2 Dev Manager Full Stack - EFREI Bordeaux - 2026-2027 - Alexandre STOPPINI
4	
5	## 1. L'équipe
6	
7	- Nom de l'équipe : pas de nom d'équipe
8	- Adresse du dépôt : https://github.com/POWLAIR/rive-droite-express
9	
10	| Prénom et nom | Brique dont il ou elle est responsable |
11	| --- | --- |
12	| Lenny JEAN-… [+25198 car.]
```

</details>

- **Bash** : `for f in BACKLOG.md GLOSSARY.md JOURNAL_IA.md README.md src/types.ts adr/0001-typescript-node.md docs/decisions/ADR-000-template.md package.json .gitignore docker-compose.yaml tsconfig.json biome.json .claude/settings.json; do echo "===== $f"; cat "$f"; done`

<details><summary>Résultat</summary>

```text
===== BACKLOG.md
# Backlog

Deux personnes, tickets verticaux : chaque brique a un responsable et se développe, se teste et se mesure sans attendre l'autre. Un ticket est fini quand son test passe, que son responsable l'explique sans l'IA et que le journal IA est à jour.

| Responsable | Briques proposées |
| --- | --- |
| A | 1 Rattacher l'adresse, 2 Attribuer la commande |
| B | 3 Calculer un te… [+10812 car.]
```

</details>

- **Bash** : `cat .claude/dogu.lock.json | head -60; echo ====; cat .cursor/rules/ironbee-devtools-use.mdc | head -30; echo ====; head -20 .claude/skills/revue/SKILL.md; echo ===; ls conversations-ia scripts; echo ===; cat ressource/PROMPT_GENERATEUR.md`

<details><summary>Résultat</summary>

```text
{
  "catalog": "POWLAIR/dogu@0618ef6c3b62ac62bec8ebb905c888b57927809c",
  "profile": {
    "name": "rive-droite-express",
    "kind": "cli",
    "stack": ["typescript", "nodejs", "pnpm", "vitest", "postgresql", "docker", "github"],
    "needs": ["tests", "benchmark", "docs"],
    "phase": "conception",
    "conventions": {
      "docLanguage": "fr",
      "codeLanguage": "en",
      "commits": "co… [+15139 car.]
```

</details>

- **Bash** : `grep -oiE 'https?://[^"<> ]+' ressource/EFREI_AlgoComparative_J6.html | sort -u | head -30; grep -oiE '.{120}(licence|ODbL|Etalab|229 ?329|46 ?565).{120}' ressource/EFREI_AlgoComparative_J6.html | head -10`

<details><summary>Résultat</summary>

```text
http://www.w3.org/1999/xlink`,Ql=Symbol(`_vei`),$l=/(Once|Passive|Capture)$/,eu=/^on:?(?:Once|Passive|Capture)$/,tu=0,nu=Promise.resolve(),ru=()=
http://www.w3.org/2000/svg'
http://www.w3.org/2000/svg',
http://www.w3.org/2000/svg`,OY=800,kY=null;function
http://www.w3.org/2000/svg`,`defs`),r=document.createElementNS(`http://www.w3.org/2000/svg`,`marker`),i=document.createElementNS(`http://www.w3.o… [+3742 car.]
```

</details>

- **Bash** : `grep -rn --exclude-dir=node_modules --exclude-dir=ressource --exclude-dir=conversations-ia -e 'docs/decisions' -e 'générer' -e 'startNode' -e 'ADR-000' -e 'docs/adr' . ; echo ===; cat .claude/skills/sync-docs/SKILL.md; echo ===; cat .claude/skills/verifier/SKILL.md; echo; sed -n 60,200p .claude/dogu… [+39 car.]`

<details><summary>Résultat</summary>

```text
./docs/conception.md:43:Commande unique `générer <graine> <échelle>`, JSON dans `data/<échelle>/`. Échelles : petite 600 commandes / 10 coursiers, moyenne 3 000 / 40, grande 9 000 / 120. Cas limites dès la petite échelle : adresse inexistante, deux commandes à la même adresse dans la même minute, commande plus volumineuse que toutes les caisses, deux commandes à la même heure limite.
./docs/concep… [+2680 car.]
```

</details>

### Claude (10:49:03)

Je viens de tout lire (fiche, conception, CLAUDE.md, BACKLOG, GLOSSARY, JOURNAL_IA, README, `src/types.ts`, `adr/`, `docs/decisions/`, `package.json`, et en plus `.gitignore`, `biome.json`, le lock dogu et `ressource/PROMPT_GENERATEUR.md`). Je n'ai rien modifié. Voici les écarts avec la fiche, puis les questions qui me bloquent.

## Écarts trouvés

Les points marqués ★ s'ajoutent à ta liste.

### `docs/conception.md`
1. **Brique 1** : il manque la règle de rattachement (normalisation, numéro / voie / commune, Levenshtein ≤ 2, un seul meilleur candidat), les critères « ≥ 95 % retrouvées » et « zéro inexistante rattachée », et le détail de pg_trgm (GiST, repli sur GIN). ★
2. **Brique 2** :
   - elle dit « les plus proches » au lieu de « de retour au dépôt le plus tôt » ;
   - il manque l'égalité départagée par l'identifiant, la remise en file, le tri complet comme référence, et le fait que la brique 2 n'appelle jamais la brique 3. ★
3. **Brique 3** : il manque plusieurs choses ★ :
   - les trois représentations (matrice, listes, tableaux compacts) ;
   - le cache dépôt ↔ tout point (deux Dijkstra complets au démarrage) ;
   - l'heuristique A* (vitesse maximale) et l'arrêt dès que la cible est fixée ;
   - `Infinity`, que le banc écrit « injoignable ».
4. **Brique 4** : il manque Held-Karp, le backtracking, les 3 conditions de départ et l'écart assumé sur la « tournée en cours ». ★ Il manque aussi les commandes urgentes chargées d'office et le refus d'office d'une commande trop grosse.
5. **Seuils chiffrés** : il ne reste que 50 ms pour la brique 1. Les seuils 5, 8 et 50 ms des autres briques manquent.
6. **Générateur** :
   - la commande est écrite `générer` à deux endroits (ligne 43 et roadmap ligne 81) ;
   - il manque la graine 2026, les disques et les paramètres (fautes 20 % / 5 %, volumes, montants, caisses 100/150/200 L, profil 20 % au pic) ★ ;
   - il manque les deux sortes d'adresse inexistante ★.
7. **Modèle de données** ★ :
   - le coursier a encore un « point de départ sur le réseau » ;
   - il manque l'adresse du référentiel, le dépôt, la tournée et le nœud résolu de la commande.
8. **Parcours** ★ :
   - l'étape 2 dit « cinq coursiers proches (briques 2 et 3) » : c'est la brique 2 seule, et la brique 3 sert la brique 4 ;
   - l'étape 4 n'a pas la méthode du seuil (horloge simulée, dichotomie, 1 %, refus comptés à part, tranches de distance, 2ᵉ dichotomie sur le nombre de vélos, deux configurations de la brique 4).
9. **Dépôt unique et échelles en disques** : absents.
10. **Section « Outillage Claude »** : encore « à compléter ». Je peux la remplir à partir du lock dogu, qui liste les assets installés.
11. **Questions ouvertes** : il manque la licence, la lecture de la « tournée en cours » et l'acceptation des disques, soit les questions du §7 de la fiche. ★ Les « décisions prises » n'ont pas le dépôt unique, les disques, la graine ni la méthode du seuil. ★
12. **Références** : elles pointent `ressource/FICHE_DE_CADRAGE.md`, qui est le gabarit du cours. La vraie fiche est à la racine. ★

### `GLOSSARY.md`
13. La définition de la « tournée en cours » est fausse.
14. Il manque les termes de ta liste. ★ Il en manque d'autres :
    - tournée (dépôt → livraisons → dépôt), départ, caisse, rattacher ;
    - carrefour / nœud, tronçon, composante connexe, disque, nœud fixé ;
    - la définition d'« échelle » ne parle pas du territoire.

### `BACKLOG.md`
15. Il dit encore A / B. Il manque « Découper les disques » et « Figer les interfaces ».
16. ★ Pour le générateur, « fini quand » doit aussi vérifier les volumes et les cas limites, comme le dit la fiche. La phrase « le générateur… c'est le seul point partagé » est fausse maintenant que les interfaces sont partagées aussi. Le ticket écrit « brute force », la fiche « force brute ».

### `CLAUDE.md`
17. Structure, Commandes et Règles sont encore des gabarits, et la phase en cours est périmée.
18. ★ Ce fichier est suivi par dogu (bloc `CLAUDE.md#dogu:claude-md` dans le lock). Le modifier le fera apparaître « modifié localement » dans `/dogu:status`. C'est normal, mais à savoir.

### ADR
19. Il y a deux emplacements. ★ Leurs conventions diffèrent aussi : `ADR-XXX` avec date et statut d'un côté, `0001-…` sans date ni statut de l'autre. Je propose de garder seulement `adr/0000-template.md`, au format de `0001`, avec date et statut, et de supprimer `docs/decisions/`. `adr/0001` gagnerait date et statut.

### `JOURNAL_IA.md`
20. La section socle est faite de « … ». ★ La séance de questionnement sur les briques de la fiche n'y est pas non plus, alors qu'elle est exportée dans `conversations-ia/`.

### `README.md`
21. Le seuil n'est indiqué que pour la brique 1. Il manque des approches : Held-Karp, backtracking, tri complet, matrice / listes / tableaux compacts. Il manque aussi les disques, le dépôt unique et la graine 2026. ★

### `src/types.ts`
22. `startNode` doit partir, `Order` n'a pas de nœud résolu, et `Address`, `Depot`, la tournée et l'interface de chaque brique manquent. ★ `SCALES` n'a ni le rayon du disque ni le volume au pic.

### Divers ★
23. `.cursor/rules/ironbee-devtools-use.mdc` est un fichier versionné qui n'a rien à voir avec le projet (règle d'un outil Cursor). Il est sans doute arrivé là par accident.

### Ambiguïtés dans la fiche elle-même
- §3 : la licence est « … ».
- §5 : la colonne « Qui » vaut « … » pour trois tickets communs (récupérer les données, découper les disques, générateur).

## Mes questions avant de modifier quoi que ce soit

1. **Données du cours** : as-tu eu en séance l'adresse du dépôt du cours ? Et la licence ? Et des réponses aux deux autres questions du §7 (lecture de la « tournée en cours », échelles en disques) ?
2. **Tickets communs** : le BACKLOG actuel donne « Récupérer les données » à A (Lenny) et le générateur à B (Paul). On garde ça ? Et qui prend « Découper les disques » ? Je reporterai la réponse dans le BACKLOG ; dis-moi si je la reporte aussi dans la fiche.
3. **ADR** : d'accord pour `adr/` seul, avec un gabarit `adr/0000-template.md`, et la suppression de `docs/decisions/` ?
4. **Phase en cours** : le critère de la phase 1 est rempli. Je passe `CLAUDE.md` en « Phase 2 — POC » ?
5. **`.cursor/rules/ironbee-devtools-use.mdc`** : je le supprime ou je n'y touche pas ?

Quand j'ai tes réponses, j'applique les corrections de doc (avec `domain-modeling` pour le glossaire). Ensuite je te propose les interfaces de `src/types.ts` à l'étape 1. J'y aurai deux questions : faut-il représenter le temps en minutes depuis minuit ou en ISO, et les identifiants en nombres ou en chaînes, ce qui change le départage des égalités.

### Utilisateur (10:50:18)

Merci, la liste est bonne. Tu peux traiter les 23 écarts. Mes réponses :

1. Données du cours :
   - adresse du dépôt du cours : [l'URL si tu l'as, sinon : « pas encore, la question reste ouverte »]
   - licence : [la licence, sinon : « inconnue, reste ouverte »]
   - « tournée en cours » = tournée en préparation au dépôt : [acceptée / pas de réponse]
   - échelles en disques : [acceptées / pas de réponse]
   Ce qui n'a pas de réponse reste dans les questions ouvertes de la conception et dans le §7 de la fiche. N'invente rien.

2. Tickets communs :
   - « Récupérer les données » → Lenny ;
   - « Générateur » → Paul ;
   - « Découper les disques » → Paul. C'est du travail de graphe (plus grande composante connexe), proche de la brique 3.
   - « Figer les interfaces » → les deux.
   Reporte-le dans le BACKLOG **et** dans la fiche §5 : la fiche est la source de vérité, elle ne doit pas garder de « … ».

3. ADR : oui. Un seul dossier `adr/`, gabarit `adr/0000-template.md` au format de 0001 avec date et statut, suppression de `docs/decisions/`, date et statut ajoutés à 0001.

4. Phase : oui, passe en « Phase 2 — POC ». Les tickets du sprint 1 sont exactement le contenu du POC.

5. `.cursor/rules/ironbee-devtools-use.mdc` : n'y touche pas pour l'instant. Lenny utilise peut-être Cursor, je lui demande. Note-le dans ton récapitulatif de fin.

Le fichier CLAUDE.md marqué « modifié localement » par dogu : c'est OK, c'est voulu.

Pour tes deux questions de l'étape 1, voici mon orientation. Challenge-la si tu vois un problème :
- Temps : un entier en **secondes depuis minuit du jour simulé**, partout dans le code et dans le JSON du générateur. Pas d'ISO : l'horloge est simulée, les comparaisons doivent être triviales, et les temps de trajet du réseau tombent naturellement en secondes. L'ISO n'apparaît qu'à l'affichage si besoin.
- Identifiants :
  - nœuds du réseau : des **entiers denses 0..V-1**, réindexés au chargement, pour les tableaux compacts (CSR) de la brique 3. On garde la correspondance avec l'identifiant d'origine du cours.
  - commandes et coursiers : des **entiers séquentiels** produits par le générateur. Le départage des égalités devient une simple comparaison numérique, et l'identifiant suit l'ordre d'arrivée.
  - adresses du référentiel : on garde l'identifiant d'origine du cours, en chaîne.

Applique les corrections de doc, puis propose-moi les interfaces sans les écrire.

### Claude (10:50:39)

Je traite les 23 écarts. Note : le point 1 de ta réponse a gardé ses gabarits `[…]` non remplis. Je le lis donc comme « pas de réponse » sur les quatre sujets : tout reste ouvert, rien d'inventé. Je charge d'abord le skill de modélisation du domaine pour le glossaire.

- **Skill** : `mattpocock-skills:domain-modeling`

<details><summary>Résultat</summary>

```text
Launching skill: mattpocock-skills:domain-modeling
```

</details>

### Utilisateur (10:50:40)

Base directory for this skill: /home/paul/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/engineering/domain-modeling

# Domain Modeling

Actively build and sharpen the project's domain model as you design. This is the *active* discipline: challenging terms, inventing edge-case scenarios, and writing the glossary and decisions down the moment they crystallise. (Merely *reading* `GLOSSARY.md` for vocabulary is not this skill: that's a one-line habit any skill can do. This skill is for when you're changing the model, not just consuming it.)

## File structure

Most repos have a single context:

```
/
├── GLOSSARY.md
├── docs/
│   └── adr/
│       ├── 0001-event-sourced-orders.md
│       └── 0002-postgres-for-write-model.md
└── src/
```

If a `GLOSSARY-MAP.md` exists at the root, the repo has multiple contexts. The map points to where each one lives:

```
/
├── GLOSSARY-MAP.md
├── docs/
│   └── adr/                          ← system-wide decisions
├── src/
│   ├── ordering/
│   │   ├── GLOSSARY.md
│   │   └── docs/adr/                 ← context-specific decisions
│   └── billing/
│       ├── GLOSSARY.md
│       └── docs/adr/
```

Create files lazily: only when you have something to write. If no `GLOSSARY.md` exists, create one when the first term is resolved. If no `docs/adr/` exists, create it when the first ADR is needed.

## During the session

### Challenge against the glossary

When the user uses a term that conflicts with the existing language in `GLOSSARY.md`, call it out immediately. "Your glossary defines 'cancellation' as X, but you seem to mean Y. Which is it?"

### Sharpen fuzzy language

When the user uses vague or overloaded terms, propose a precise canonical term. "You're saying 'account': do you mean the Customer or the User? Those are different things."

### Discuss concrete scenarios

When domain relationships are being discussed, stress-test them with specific scenarios. Invent scenarios that probe edge cases and force the user to be precise about the boundaries between concepts.

### Cross-reference with code

When the user states how something works, check whether the code agrees. If you find a contradiction, surface it: "Your code cancels entire Orders, but you just said partial cancellation is possible. Which is right?"

### Update GLOSSARY.md inline

When a term is resolved, update `GLOSSARY.md` right there. Don't batch these up: capture them as they happen. Use the format in [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md).

`GLOSSARY.md` should be totally devoid of implementation details. Do not treat `GLOSSARY.md` as a spec, a scratch pad, or a repository for implementation decisions. It is a glossary and nothing else.

### Offer ADRs sparingly

Only offer to create an ADR when all three are true:

1. **Hard to reverse**: the cost of changing your mind later is meaningful
2. **Surprising without context**: a future reader will wonder "why did they do it this way?"
3. **The result of a real trade-off**: there were genuine alternatives and you picked one for specific reasons

If any of the three is missing, skip the ADR. Use the format in [ADR-FORMAT.md](./ADR-FORMAT.md).

- **Bash** : `cat /home/paul/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/engineering/domain-modeling/GLOSSARY-FORMAT.md /home/paul/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/engineering/domain-modeling/ADR-FORMAT.md; cd /home/paul/efrei-project/ri… [+90 car.]`

<details><summary>Résultat</summary>

```text
# GLOSSARY.md Format

## Structure

ʼʼʼmd
# {Context Name}

{One or two sentence description of what this context is and why it exists.}

## Language

**Order**:
{A one or two sentence description of the term}
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment sent to a customer after delivery.
_Avoid_: Bill, payment request

**Customer**:
A person or organization that places order… [+6271 car.]
```

</details>

### Claude (10:50:49)

Je lance un agent qui lit les trois exports de conversation, pour préparer le brouillon du journal IA pendant que je corrige la doc.

- **Agent** : `Extract AI journal facts from exports`

<details><summary>Résultat</summary>

```text
Async agent launched successfully. (This tool result is internal metadata — never quote or paste any part of it, including the agentId below, into a user-facing reply.)
agentId: ad187ffd6fdc63c2e (internal ID - do not mention to user. Use SendMessage with to: 'ad187ffd6fdc63c2e', summary: '<5-10 word recap>' to continue this agent.)
The agent is working in the background. You will be notified auto… [+670 car.]
```

</details>

### Claude (10:51:24)

Pendant que l'agent lit les exports, je réécris le glossaire. Je choisis un terme par concept et j'écarte les synonymes.

- **Write** : `/home/paul/efrei-project/rive-droite-express/GLOSSARY.md`

<details><summary>Résultat</summary>

```text
The file /home/paul/efrei-project/rive-droite-express/GLOSSARY.md has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

- **Bash** : `python3 -c " import json;d=json.load(open('.claude/dogu.lock.json')) for a in d['assets']: print(a['id'], a['version'], list(a.get('files',{}).keys())) print({k:v for k,v in d.items() if k not in ('assets','profile')})"`

<details><summary>Résultat</summary>

```text
adr 1.0.0 []
claude-md 1.2.0 ['CLAUDE.md#dogu:claude-md']
deny-secrets 1.0.0 ['.claude/settings.json#permissions']
docker-compose 0.1.0 ['.claude/skills/docker-compose/SKILL.md']
format-apres-edition 0.2.0 ['.claude/hooks/format.mjs', '.claude/settings.json#hooks']
garde-secrets 0.2.0 ['.claude/hooks/garde_secrets.py', '.claude/settings.json#hooks']
gh-lecture 1.0.0 ['.claude/settings.json#permiss… [+379 car.]
```

</details>

### Claude (10:51:59)

Le glossaire est fait. Je passe à `docs/conception.md`, que je réaligne sur la fiche section par section.

- **Write** : `/home/paul/efrei-project/rive-droite-express/docs/conception.md`

<details><summary>Résultat</summary>

```text
The file /home/paul/efrei-project/rive-droite-express/docs/conception.md has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

### Claude (10:52:56)

L'agent a rendu son relevé. J'écris le brouillon du journal IA à partir de ce qu'il a trouvé dans les trois sessions.

- **Write** : `/home/paul/efrei-project/rive-droite-express/JOURNAL_IA.md`

<details><summary>Résultat</summary>

```text
The file /home/paul/efrei-project/rive-droite-express/JOURNAL_IA.md has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

### Claude (10:53:08)

Je corrige maintenant BACKLOG, la fiche §5 et les ADR.

- **Write** : `/home/paul/efrei-project/rive-droite-express/BACKLOG.md`
- **Bash** : `python3 - <<'EOF' p='FICHE_DE_CADRAGE.md' s=open(p,encoding='utf-8').read() reps=[ ("| Récupérer adresses et réseau routier du dépôt du cours | commun | ... |","| Récupérer adresses et réseau routier du dépôt du cours | commun | Lenny |"), ("(plus grande composante connexe) | commun | ... |","(plus … [+299 car.]`

<details><summary>Résultat</summary>

```text
The file /home/paul/efrei-project/rive-droite-express/BACKLOG.md has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Résultat</summary>

```text
47:- Si vous partez de données ouvertes : le référentiel des adresses et le réseau routier du dépôt du cours (229 329 adresses ; 46 565 carrefours, 111 288 tronçons orientés dont 110 325 ouverts au vélo cargo) ; licence : ...
```

</details>

- **Bash** : `sed -i 's/ ; licence : \.\.\.$/ ; licence : inconnue, question ouverte (§7)./' FICHE_DE_CADRAGE.md && sed -n 47p FICHE_DE_CADRAGE.md && git log --format='%h %ad' --date=short -- adr/0001-typescript-node.md && git rm -q -r docs/decisions && ls docs`

<details><summary>Résultat</summary>

```text
- Si vous partez de données ouvertes : le référentiel des adresses et le réseau routier du dépôt du cours (229 329 adresses ; 46 565 carrefours, 111 288 tronçons orientés dont 110 325 ouverts au vélo cargo) ; licence : inconnue, question ouverte (§7).
1c3f350 2026-11-26
conception.md  17.2K
[This command modified 1 file you've previously read: FICHE_DE_CADRAGE.md. Call Read before editing.]
```

</details>

- **Bash** : `git reset -q -- docs/decisions && cat > adr/0000-template.md <<'EOF' # NNNN — Titre court de la décision  - Date : AAAA-MM-JJ - Statut : proposé | accepté | remplacé par NNNN - Brique : 1 | 2 | 3 | 4 | commun  Contexte et décision en une à trois phrases : quel problème, ce qu'on retient, pourquoi.  … [+943 car.]`

<details><summary>Résultat</summary>

```text
M BACKLOG.md
 M FICHE_DE_CADRAGE.md
 M GLOSSARY.md
 M JOURNAL_IA.md
 M adr/0001-typescript-node.md
 M docs/conception.md
 D docs/decisions/ADR-000-template.md
?? adr/0000-template.md
```

</details>

### Claude (10:53:34)

Pour CLAUDE.md, je charge le skill dédié à l'écriture pour les agents.

- **Skill** : `mattpocock-skills:writing-for-agents`

<details><summary>Résultat</summary>

```text
Launching skill: mattpocock-skills:writing-for-agents
```

</details>

### Utilisateur (10:53:34)

Base directory for this skill: /home/paul/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/productivity/writing-for-agents

Reference for writing any document an agent consumes: a skill, an `AGENTS.md` / `CLAUDE.md`, a doc reached by a pointer. The packaging differs; the writing does not: the same levers make each one predictable, since the agent takes the same _process_ every run rather than producing the same output.

When the document you're writing is a skill, read [`SKILL-MECHANICS.md`](SKILL-MECHANICS.md) for frontmatter, invocation choice, and router skills.

## Context pointers

A **context pointer** is a reference held in the agent's context that names some out-of-context material and encodes the condition for reaching it. A skill's description is one; a line in `AGENTS.md` naming a doc is the same object. The pointer's _wording_, not its target, decides when the agent reaches the material, and how reliably. A must-have target behind a weakly worded pointer is a variance bug: sharpen the wording first, and inline the material only if sharpening fails.

A pointer does two jobs: state what the material is, and list the **branches** that should trigger reaching it (a branch is a distinct case the document handles, so different runs take different paths through it). Every word of an always-loaded pointer costs on every turn, so it earns even harder pruning than the body:

- **Front-load the leading word**: the pointer is where it does its triggering work.
- **One trigger per branch.** Synonyms that rename a single branch are one branch written twice; collapse them and keep only genuinely distinct branches.
- **Cut identity the body already carries.**

## The two loads

Every document and pointer you add spends one of two budgets:

- **Context load** is the cost of always-loaded material on the agent's window: an `AGENTS.md` line, a skill description, anything sitting in context every turn, spending tokens and attention whether or not it fires.
- **Cognitive load** is the cost on the human: which documents exist and when to reach for each. The human is the index. Not a cost to minimise: it is the price of human agency; spend it where human judgement matters, remove it where it does not.

Material reached only through a pointer escapes context load at the price of the pointer's own line; material with no pointer at all rides entirely on cognitive load.

## Information hierarchy

A document is built from two content types: **steps** (the ordered actions the agent performs) and **reference** (definitions, rules, facts consulted on demand). The two mix freely: all steps (a recipe), all reference (a review's rules, this skill), or both. The core decision is where each piece sits on the **information hierarchy**, a ladder ranked by how immediately the agent needs the material:

1. **In-file step** is the primary tier: what the agent does, in order.
2. **In-file reference** is consulted on demand. Often a legitimately flat peer-set (every rule of a review on one rung), which is a fine arrangement, not a smell.
3. **Disclosed reference** is pushed out into a separate file, reached by a context pointer, loaded only when the pointer fires. Spans a sibling file in the same folder through fully external reference that lives anywhere and any document can point at.

Push too little down and the top bloats; push too much and you hide material the agent actually needs. That tension is the whole decision.

**Progressive disclosure** is the move down the ladder (out of the main file and behind a pointer) so the top stays legible. Not primarily a token optimisation: it is how the hierarchy is protected. Branching is the cleanest disclosure test: inline what every branch needs, and push behind a pointer what only some branches reach. When a document has steps, in-file reference that should be disclosed buries them and turns attending to them into a coin-flip: a variance lever, not just a legibility one.

**Co-location** is the within-file companion: where the ladder decides _how far down_ a piece sits, co-location decides _what sits beside it_ once there. Keep a concept's definition, rules, and caveats under one heading rather than scattered, so reading one part brings its neighbours with it. The test: the document should read like documentation written for the agent. Grouped material reads that way; scattered material does not. (Distinct from duplication: that repeats one meaning in two places; scattering fragments one meaning across many.)

**Sprawl** is the failure mode here: a document simply too long, even when every line is live and unique. Attention thins across the excess, and every extra line is one more to keep relevant. The cure is the ladder: disclose reference behind pointers, and split by branch or sequence so each path carries only what it needs.

## Steps and completion criteria

Every step ends on a **completion criterion**, the condition that tells the agent the work is done. Two properties make it a lever:

- **Clarity**: can the agent tell done from not-done? A vague bound ("understanding reached") invites **premature completion**: ending the step before it is genuinely done, attention slipping to _being done_. The visible steps still ahead (the **post-completion steps**) supply the pull; the criterion's clarity is the resistance. Defend in order: **sharpen the bound first** (local and cheap); only if it is irreducibly fuzzy _and_ you observe the rush, hide the later steps by splitting the sequence. Hiding only works across a real context boundary (a hand-off or a subagent dispatch; an inline call leaves the later steps in context and clears nothing).
- **Demand**: how much it requires. "Every modified model accounted for" forces thorough work where "produce a change list" does not. Demand drives **legwork** (the digging the agent does within the work, latent in the wording rather than written as its own step), and it is not step-bound: "every rule applied" binds a body of flat reference just as "every step done" binds a sequence, which is how an all-reference document still carries an exhaustiveness bar.

The strongest criteria are both checkable and exhaustive.

## When to split

Splitting one document into two spends one of the two loads, so split only when the cut earns it:

- **By sequence**: split a run of steps where the post-completion steps tempt the agent to rush the one in front of it. Keeping them out of view drives more legwork on the current task. Beware the reverse: merging sequences exposes each step's later steps to what follows, inviting premature completion.
- **By invocation**, skill-specific: see [`SKILL-MECHANICS.md`](SKILL-MECHANICS.md).

## Leading words

A **leading word** is a compact concept already living in the model's pretraining that the agent thinks with while running the document (_lesson_, _fog of war_, _tracer bullets_). Repeated as a token, never as a sentence, it accumulates a distributed definition and anchors a whole region of behaviour in the fewest tokens, by recruiting priors the model already holds. Coining your own works if you define it clearly, but a made-up word recruits no priors: you pay in definition tokens what a pretrained word gives free; reach for an existing word first.

It anchors twice. In the body, _execution_: the agent reaches for the same behaviour every time the word appears, and inside flat reference it focuses attention on a class of thing to look for. In a pointer, _invocation_: when the same word lives in your prompts, your docs, and your codebase, the agent links that shared language to the material and reaches it more reliably.

Hunt for opportunities to refactor with leading words. A triad spelled out at three sites, a pointer spending a sentence to gesture at one idea. Each is a passage begging to collapse into a single token:

- "fast, deterministic, low-overhead" → _tight_ (a _tight_ loop).
- "a loop you believe in" → _red_, turning a fuzzy gate into a binary observable state (the loop goes _red_ on the bug, or it doesn't).

You win twice: fewer tokens, and a sharper hook for the agent to hang its thinking on. Assume every document is carrying restatements that leading words retire. Go find them.

**Negation** is the failure mode beside this lever: steering by prohibition drags the forbidden behaviour into context and makes it _more_ available, not less. _Don't think of an elephant_, and the elephant is all there is; the negation is a weak modifier the strongly-activated concept overruns, so the ban half-reads as an instruction to do the thing. Prompt the **positive**: state the target behaviour ("write one-line comments") so the banned one is never spoken. A prohibition earns its place only as a hard guardrail you cannot phrase positively; even then, pair it with the positive target so attention lands on what to do.

## Pruning

- Keep each meaning in a **single source of truth**: one authoritative place, so changing the behaviour is a one-place edit. **Duplication** (the same meaning in more than one place) costs maintenance and tokens, and inflates a meaning's prominence on the ladder past its real rank. (The accidental inverse of a leading word, which repeats a token on purpose, never the meaning.)
- The **environment** is a source of truth too (`package.json` scripts, config files, the directory layout, `--help` output), and a document that restates it is a **cache**: a copy of a lookup, earning its load only when the lookup is expensive. Cache what the agent cannot find by looking: the unwritten convention, the reason behind a choice, the gotcha no config confesses. Leave the one-file, one-command lookups to the environment, where they cannot go stale.
- Check every line for **relevance**: does it still bear on what the document does? A line loses relevance by never bearing on the task (mere exposition, or a branch that should be disclosed) or by going stale as the behaviour or world it describes changes. Shorter documents are easier to keep relevant. Without a pruning discipline the default fate is **sediment**: stale layers that settle because adding feels safe and removing feels risky, until you must core down through them to find what is still live.
- Hunt **no-ops** sentence by sentence: an instruction the model already obeys by default pays load to say nothing. The test (does it change behaviour versus the default?) is model-relative, not reader-relative: two people disagreeing about a no-op disagree about the default, and settle it by running the document, not by debate. When a sentence fails, delete the whole sentence rather than trim words from it. The test also grades leading words: a word too weak to beat the default (_be thorough_ when the agent is already thorough-ish) is a no-op, and the fix is a stronger word (_relentless_), not a different technique.

- **Bash** : `cat -A CLAUDE.md | grep -n 'dogu\|<!--' ; wc -l CLAUDE.md`

<details><summary>Résultat</summary>

```text
23:<!-- dogu:claude-md -->$
29:<!-- /dogu:claude-md -->$
33
```

</details>

- **Read** : `/home/paul/efrei-project/rive-droite-express/CLAUDE.md`

<details><summary>Résultat</summary>

```text
1	# Rive Droite Express
2	
3	Application de livraison en moins de deux heures pour la start-up fictive Rive Droite Express (sujet 2 du rendu 2 d'algorithmie comparative, EFREI Bordeaux). Quatre briques (rattacher l'adresse, attribuer la commande, calculer un temps de trajet, insérer et charger), chacune comparant au moins deux approches par la mesure, avec un ADR par brique.
4	
5	**Conception comp… [+1158 car.]
```

</details>

- **Bash** : `python3 - <<'EOF' p='CLAUDE.md' s=open(p,encoding='utf-8').read() head, rest = s.split('## Structure',1) _, tail = rest.split('<!-- dogu:claude-md -->',1) dogu = '<!-- dogu:claude-md -->' + tail.split('## Phase en cours')[0] new = head.replace("**Conception complète : @docs/conception.md** — à relir… [+2584 car.]`

<details><summary>Résultat</summary>

```text
# Rive Droite Express

Application de livraison en moins de deux heures pour la start-up fictive Rive Droite Express (sujet 2 du rendu 2 d'algorithmie comparative, EFREI Bordeaux). Quatre briques (rattacher l'adresse, attribuer la commande, calculer un temps de trajet, insérer et charger), chacune comparant au moins deux approches par la mesure, avec un ADR par brique.

**Conception complète : @do… [+328 car.]
```

</details>

- **Read** : `/home/paul/efrei-project/rive-droite-express/CLAUDE.md`

<details><summary>Résultat</summary>

```text
7	## Structure
8	
9	ʼʼʼ
10	src/types.ts         types de domaine et interface de chaque brique, partagés
11	src/01-address-matching/   brique 1 (Lenny) : une approche par fichier
12	src/02-order-assignment/   brique 2 (Lenny)
13	src/03-travel-time/        brique 3 (Paul)
14	src/04-route-insertion/    brique 4 (Paul)
15	bench/               générateur de données et banc de mesure, résultats
16	test… [+1071 car.]
```

</details>

- **Bash** : `python3 - <<'EOF' p='CLAUDE.md' s=open(p,encoding='utf-8').read() old=s[s.index(''''\nsrc/types.ts'):s.index('## Commandes')] new='''''' src/types.ts               types de domaine et interface de chaque brique, partagés src/01-address-matching/   brique 1 (Lenny), une approche par fichier src/02-or… [+1083 car.]`

<details><summary>Résultat</summary>

```text
## Structure

ʼʼʼ
src/types.ts               types de domaine et interface de chaque brique, partagés
src/01-address-matching/   brique 1 (Lenny), une approche par fichier
src/02-order-assignment/   brique 2 (Lenny)
src/03-travel-time/        brique 3 (Paul)
src/04-route-insertion/    brique 4 (Paul)
bench/                     générateur de données, banc de mesure et résultats
tests/              … [+692 car.]
```

</details>

### Claude (10:54:11)

CLAUDE.md est rempli. Je retire « une approche par fichier » de la structure : c'est un choix d'organisation qui n'est pas encore tranché, et je le proposerai à l'étape 1. Ensuite, le README.

- **Edit** : `/home/paul/efrei-project/rive-droite-express/CLAUDE.md`
- **Write** : `/home/paul/efrei-project/rive-droite-express/README.md`

<details><summary>Résultat</summary>

```text
The file /home/paul/efrei-project/rive-droite-express/CLAUDE.md has been updated successfully. (note: the file had been modified on disk since you last read it — the edit applied cleanly, but the file contains other changes not in your context. Read it before edits that depend on surrounding content.)
```

</details>

<details><summary>Résultat</summary>

```text
The file /home/paul/efrei-project/rive-droite-express/README.md has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

### Claude (10:54:26)

Les corrections de doc sont faites. Je charge le skill de conception de modules pour préparer les interfaces de l'étape 1.

- **Skill** : `mattpocock-skills:codebase-design`

<details><summary>Résultat</summary>

```text
Launching skill: mattpocock-skills:codebase-design
```

</details>

### Utilisateur (10:54:26)

Base directory for this skill: /home/paul/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/1.3.1/skills/engineering/codebase-design

# Codebase Design

Design **deep modules**: a lot of behaviour behind a small interface, placed at a clean seam, testable through that interface. Use this language and these principles wherever code is being designed or restructured. The aim is leverage for callers, locality for maintainers, and testability for everyone.

## Glossary

Use these terms exactly: don't substitute "component," "service," "API," or "boundary." Consistent language is the whole point.

**Module**: anything with an interface and an implementation. Deliberately scale-agnostic: a function, class, package, or tier-spanning slice. _Avoid_: unit, component, service.

**Interface**: everything a caller must know to use the module correctly: the type signature, but also invariants, ordering constraints, error modes, required configuration, and performance characteristics. _Avoid_: API, signature (too narrow, they refer only to the type-level surface).

**Implementation**: what's inside a module, its body of code. Distinct from **Adapter**: a thing can be a small adapter with a large implementation (a Postgres repo) or a large adapter with a small implementation (an in-memory fake). Reach for "adapter" when the seam is the topic; "implementation" otherwise.

**Depth**: leverage at the interface. The amount of behaviour a caller (or test) can exercise per unit of interface they have to learn. A module is **deep** when a large amount of behaviour sits behind a small interface, **shallow** when the interface is nearly as complex as the implementation.

**Seam** _(Michael Feathers)_: a place where you can alter behaviour without editing in that place; the *location* at which a module's interface lives. Where to put the seam is its own design decision, distinct from what goes behind it. _Avoid_: boundary (overloaded with DDD's bounded context).

**Adapter**: a concrete thing that satisfies an interface at a seam. Describes *role* (what slot it fills), not substance (what's inside).

**Leverage**: what callers get from depth. More capability per unit of interface they learn. One implementation pays back across N call sites and M tests.

**Locality**: what maintainers get from depth. Change, bugs, knowledge, and verification concentrate in one place rather than spreading across callers. Fix once, fixed everywhere.

## Deep vs shallow

**Deep module** = small interface + lots of implementation:

```
┌─────────────────────┐
│   Small Interface   │  ← Few methods, simple params
├─────────────────────┤
│                     │
│  Deep Implementation│  ← Complex logic hidden
│                     │
└─────────────────────┘
```

**Shallow module** = large interface + little implementation (avoid):

```
┌─────────────────────────────────┐
│       Large Interface           │  ← Many methods, complex params
├─────────────────────────────────┤
│  Thin Implementation            │  ← Just passes through
└─────────────────────────────────┘
```

When designing an interface, ask:

- Can I reduce the number of methods?
- Can I simplify the parameters?
- Can I hide more complexity inside?

## Principles

- **Depth is a property of the interface, not the implementation.** A deep module can be internally composed of small, mockable, swappable parts; they just aren't part of the interface. A module can have **internal seams** (private to its implementation, used by its own tests) as well as the **external seam** at its interface.
- **The deletion test.** Imagine deleting the module. If complexity vanishes, it was a pass-through. If complexity reappears across N callers, it was earning its keep.
- **The interface is the test surface.** Callers and tests cross the same seam. If you want to test *past* the interface, the module is probably the wrong shape.
- **One adapter means a hypothetical seam. Two adapters means a real one.** Don't introduce a seam unless something actually varies across it.

## Designing for testability

Good interfaces make testing natural:

1. **Accept dependencies, don't create them.**

   ```typescript
   // Testable
   function processOrder(order, paymentGateway) {}

   // Hard to test
   function processOrder(order) {
     const gateway = new StripeGateway();
   }
   ```

2. **Return results, don't produce side effects.**

   ```typescript
   // Testable
   function calculateDiscount(cart): Discount {}

   // Hard to test
   function applyDiscount(cart): void {
     cart.total -= discount;
   }
   ```

3. **Small surface area.** Fewer methods = fewer tests needed. Fewer params = simpler test setup.

## Relationships

- A **Module** has exactly one **Interface** (the surface it presents to callers and tests).
- **Depth** is a property of a **Module**, measured against its **Interface**.
- A **Seam** is where a **Module**'s **Interface** lives.
- An **Adapter** sits at a **Seam** and satisfies the **Interface**.
- **Depth** produces **Leverage** for callers and **Locality** for maintainers.

## Rejected framings

- **Depth as ratio of implementation-lines to interface-lines** (Ousterhout): rewards padding the implementation. We use depth-as-leverage instead.
- **"Interface" as the TypeScript `interface` keyword or a class's public methods**: too narrow: interface here includes every fact a caller must know.
- **"Boundary"**: overloaded with DDD's bounded context. Say **seam** or **interface**.

## Going deeper

- **Deepening a cluster given its dependencies**, see [DEEPENING.md](DEEPENING.md): dependency categories, seam discipline, and replace-don't-layer testing.
- **Exploring alternative interfaces**, see [DESIGN-IT-TWICE.md](DESIGN-IT-TWICE.md): spin up parallel sub-agents to design the interface several radically different ways, then compare on depth, locality, and seam placement.

### Claude (10:57:14)

Les corrections de doc sont faites (détail en fin de message). Voici l'étape 1 : je propose les interfaces de `src/types.ts` sans rien écrire. Je n'ai lancé ni `pnpm check` ni `sync-docs` : c'est l'étape 3, après ta validation.

## Ton orientation, challengée

Je suis d'accord sur le fond. Cinq précisions :

1. **Secondes entières : il faut aussi arrondir les tronçons.** Les instants du générateur sont entiers, mais un temps de trajet est une somme de tronçons. Si un tronçon vaut longueur / vitesse, on obtient des décimales. Deux algorithmes qui additionnent dans un ordre différent peuvent alors s'écarter d'un millionième, et le test « même temps minimal pour Dijkstra et A* » casse.
   - Je propose d'arrondir le temps de chaque tronçon à la seconde au chargement, avec un minimum de 1 s. Tout reste entier et les tests comparent avec `toBe`.
   - L'erreur est de ± 0,5 s par tronçon, nulle en moyenne : c'est négligeable devant 2 h.
2. **`Infinity` est la seule exception** au type « entier ». Je l'écris dans le commentaire du type.
3. **Les indices de nœuds ne sortent jamais de la mémoire.** Ils dépendent du disque chargé : le même carrefour n'a pas le même indice à la petite et à la grande échelle. Le JSON ne garde que des identifiants d'origine (adresse, dépôt). Le générateur n'écrit d'ailleurs aucun nœud : une commande pointe vers une adresse.
4. **Identifiants séquentiels.** Le générateur doit trier par horodatage avant de numéroter, à partir de 0. Pour les coursiers, des identifiants de 0 à C-1 permettent d'indexer des tableaux.
5. **Heures limites après minuit.** Une commande à 22h30 a une heure limite à 88 200 s. On n'applique pas de modulo 86 400.

## Proposition de `src/types.ts`

```ts
/**
 * Shared domain types and one interface per brick (vocabulary: GLOSSARY.md).
 * Each approach implements its brick's interface; the bench plugs approaches in through the factories.
 */

// ── Units and identifiers ─────────────────────────────────────────────

/** Integer seconds since midnight of the simulated day, or a duration. Infinity = unreachable. */
export type Seconds = number;
/** Dense index 0..V-1 of a crossing in the loaded network. Memory only, never written to JSON. */
export type NodeId = number;
/** Sequential from 0, assigned by the generator in arrival order: tie-breaking by id = by arrival. */
export type OrderId = number;
/** Sequential 0..C-1, assigned by the generator. */
export type CourierId = number;
/** Original identifier from the course referential. */
export type AddressId = string;

export const SEED = 2026;
export const DELIVERY_WINDOW: Seconds = 2 * 3600; // deadline = placedAt + 2 h
export const HANDOVER: Seconds = 3 * 60;          // remise à la porte
export const LOADING: Seconds = 5 * 60;           // chargement au dépôt
export const MAX_WAIT: Seconds = 15 * 60;         // départ, condition (c)

export type Scale = "petite" | "moyenne" | "grande";
export const SCALES: Record<Scale, {
  radiusKm: number | null; // null = whole referential
  orders: number;
  peakHourOrders: number;
  couriers: number;
}> = {
  petite:  { radiusKm: 2,    orders: 600,  peakHourOrders: 600,  couriers: 10 },
  moyenne: { radiusKm: 6,    orders: 3000, peakHourOrders: 600,  couriers: 40 },
  grande:  { radiusKm: null, orders: 9000, peakHourOrders: 1800, couriers: 120 },
};

// ── Domain ────────────────────────────────────────────────────────────

export interface RoadEdge { from: NodeId; to: NodeId; lengthMeters: number; seconds: Seconds }

/** One scale's network: bike-open directed edges, largest connected component only. */
export interface RoadNetwork {
  nodeCount: number;
  sourceIds: readonly string[]; // NodeId → original course id
  lat: Float64Array;            // A* heuristic, disk cut, distance bands
  lon: Float64Array;
  edges: readonly RoadEdge[];
}

export interface Address { id: AddressId; number: string; street: string; city: string; node: NodeId }
export interface Depot { node: NodeId }

/** An order as generated. */
export interface Order {
  id: OrderId;
  placedAt: Seconds;
  deadline: Seconds;
  typedAddress: string;                 // la saisie, commune comprise
  expectedAddressId: AddressId | null;  // bench ground truth only; null = nonexistent address
  volumeLiters: number;
  amountEuros: number;
}
/** An order whose typed address was matched: the only kind bricks 2 and 4 ever see. */
export interface MatchedOrder extends Order { address: Address }

export interface Courier { id: CourierId; capacityLiters: number }

/** Tour being prepared at the depot: depot → orders in delivery order → depot. */
export interface Tour {
  courierId: CourierId;
  departAt: Seconds; // earliest departure the simulation guarantees, loading included
  orders: readonly MatchedOrder[];
}

/** Bench counters, injected at construction and incremented by the approach. */
export type Counters<K extends string> = Record<K, number>;

// ── Brick 1: match the typed address ──────────────────────────────────

export type MatchResult = { matched: true; address: Address } | { matched: false };
export interface AddressMatcher { match(typed: string): Promise<MatchResult> }
export type MatchCounters = Counters<"postingsScanned" | "candidatesCompared">;
export type AddressMatcherFactory =
  (addresses: readonly Address[], counters?: MatchCounters) => Promise<AddressMatcher>;

// ── Brick 2: queue by deadline, top couriers by return time ───────────

export interface OrderQueue {
  push(order: MatchedOrder): void;
  /** Earliest deadline first, then smallest id. */
  pop(): MatchedOrder | undefined;
  readonly size: number;
}
export type OrderQueueFactory = () => OrderQueue;

/** returnAt is clamped to "now" by the caller for couriers already at the depot. */
export interface CourierSlot { courierId: CourierId; returnAt: Seconds }
/** The k earliest returns, sorted by returnAt then id; fewer than k if fewer slots. */
export type PickCouriers = (slots: readonly CourierSlot[], k: number) => CourierSlot[];

// ── Brick 3: travel time ──────────────────────────────────────────────

export interface TravelTime {
  /** Exact minimal cycling time; Infinity if unreachable. */
  between(from: NodeId, to: NodeId): Seconds;
}
export type TravelCounters = Counters<"settledNodes">;
/** Builds the depot ↔ every-node cache: the bench times this call as startup cost. */
export type TravelTimeFactory =
  (network: RoadNetwork, depot: Depot, counters?: TravelCounters) => TravelTime;

// ── Brick 4: improve a tour, select a load ────────────────────────────

/** Same orders, every deadline still kept, duration ≤ input's. Identity = "insertion seule". */
export type ImproveTour = (tour: Tour, travel: TravelTime) => Tour;

export type LoadItem = Pick<Order, "id" | "volumeLiters" | "amountEuros">;
/** Non-urgent candidates only; urgent orders are loaded first and capacity is what remains. */
export type SelectLoad = (items: readonly LoadItem[], capacityLiters: number) => OrderId[];
```

## Pourquoi cette forme

- **Ids et `Seconds` en alias.** Lenny lit `deadline: Seconds` au lieu de `number`, sans le poids des types « marqués ».
- **Constantes de service** (remise, chargement, attente, fenêtre de 2 h) : la simulation et la brique 4 s'en servent toutes les deux. Une seule source.
- **`MatchedOrder`.** Les briques 2 et 4 ne peuvent pas recevoir une commande non rattachée : le compilateur l'interdit. Aucun champ optionnel `node?` à tester partout.
- **`RoadNetwork` partagé.** Il sort du découpage et sert à la brique 3, à A* et aux tranches de distance. Les **représentations** (matrice, listes, tableaux compacts) sont une seam *interne* à la brique 3 : c'est le choix de Paul, il ne figure pas dans le fichier partagé.
- **Brique 1, `Promise`.** pg_trgm est asynchrone. Un `await` sur les approches en mémoire coûte de l'ordre de la microseconde, invisible devant 50 ms. Le rattachement ne dépend pas de l'horloge : la simulation rattache toutes les commandes avant de démarrer, et elle reste synchrone.
- **Brique 2.**
  - `push` / `pop` / `size` suffit : la remise en file est un `push`, et le tri complet de référence se branche sur la même interface (c'est le ticket « file triée simple »).
  - Le top 5 est une fonction pure, sans état.
  - Le recalage de `returnAt` sur « maintenant » est écrit dans l'interface : c'est lui qui fait départager par l'identifiant deux coursiers déjà au dépôt (cas (c) de l'instance).
- **Brique 3, une seule méthode.** Le cache dépôt ↔ tout point se construit dans la fabrique. Le banc chronomètre la fabrique, ce qui donne le critère n°1 de l'ADR sans élargir l'interface.
- **Brique 4, deux fonctions pures.**
  - L'insertion au meilleur endroit n'a qu'une implémentation : ce n'est pas une seam. Elle vit dans `src/04-route-insertion/`, avec l'évaluation d'une tournée (heures d'arrivée, heure de retour), que la simulation importe.
  - Ce qui se compare, c'est l'amélioration : identité, 2-opt, recuit ou Held-Karp derrière `ImproveTour`. La « configuration simple » du seuil est identité + glouton.
  - Le recuit reçoit sa graine et son budget par fermeture (`makeAnnealing({ seed, budgetMs })`).
- **Compteurs injectés.** Un objet simple est passé à la fabrique et l'approche l'incrémente. Le banc lit l'écart avant et après chaque appel. `between()` reste propre, sans état caché ni variable globale. Je n'en mets que là où la fiche demande une mesure : listes et candidats (brique 1), nœuds fixés (brique 3). Les remises en file sont comptées par la simulation, l'écart à l'optimum par le banc.

## Questions avant d'écrire

Les deux premières viennent d'ambiguïtés de la fiche.

1. **Vitesse.** La simulation utilise-t-elle le temps des tronçons du réseau du cours, ou longueur / 15 km/h ?
   - La brique 3 sous-entend des temps variables : « maximum de longueur / temps », piste rapide sur le pont.
   - Le §2 fixe pourtant « vitesse 15 km/h ».
   - Je garde `lengthMeters` et `seconds` sur chaque tronçon en attendant.
2. **Composante connexe forte ou faible ?**
   - Forte : chaque adresse est joignable depuis le dépôt, aller et retour. Je la recommande ; le cas `Infinity` reste couvert par l'instance de référence.
   - Faible : il resterait des adresses injoignables dans les données.
3. **Arrondi des tronçons** à la seconde au chargement : d'accord ?
4. **Commande plus grosse que toutes les caisses** : elle est « refusée d'office ». Compte-t-elle dans le 1 % de refus, ou à part comme « trop loin » ?
5. **Numéro d'adresse en chaîne** (« 12 bis ») : d'accord, à confirmer quand on aura les données ?
6. **Convention** : une approche par fichier dans chaque `src/<brique>/` (par exemple `brute-force.ts`, `trigram-index.ts`) ?

Je garde une question pour `to-spec` plutôt que maintenant : en régime saturé, que faire si la tournée des commandes choisies par le sac à dos ne tient pas toutes les heures limites ?

## Corrections déjà faites (rien n'est commité)

- **`docs/conception.md`** : réécrite sur la fiche. Elle a maintenant :
  - les critères chiffrés, Held-Karp, le backtracking et le modèle de départ ;
  - le dépôt unique, les disques et la mesure du seuil ;
  - `generate`, l'outillage Claude, les décisions prises et les 4 questions ouvertes du §7.
- **`GLOSSARY.md`** : réécrit avec le skill `domain-modeling`. La « tournée en cours » est corrigée et les 10 termes demandés sont ajoutés, avec quelques autres (carrefour, tronçon, départ, chargement…). Un choix : « seuil » est réservé aux commandes par heure, les millisecondes deviennent des « critères d'acceptation ».
- **`BACKLOG.md`** : noms, 8 tickets du sprint 1 recopiés de la fiche, responsables.
- **`FICHE_DE_CADRAGE.md`** :
  - §5 : les trois « … » sont remplacés par Lenny, Paul et Paul ;
  - §3 : « licence : … » devient « inconnue, question ouverte (§7) ».

  Le §7 n'est pas modifié.
- **`CLAUDE.md`** : Structure, Commandes, 8 règles et « Phase 2 — POC ». Le bloc dogu n'est pas modifié.
- **ADR** : `adr/0000-template.md` est créé, `adr/0001` a une date (2026-11-26) et un statut, et `docs/decisions/` est supprimé.
- **`JOURNAL_IA.md`** : brouillon des trois sessions du 26 nov., à corriger. L'erreur de l'IA relevée : 20 % des commandes au pic recommandé pour toutes les échelles, ce qui contredisait le cahier des charges.
- **`README.md`** : critères et approches complètes, dépôt, disques, graine.

**Données du cours (étape 2)** : les champs de ta réponse n'étaient pas remplis. J'ai donc tout laissé ouvert (dépôt du cours, licence, « tournée en cours », disques), dans la conception et au §7, sans rien inventer. Si tu as eu des réponses en séance, donne-les-moi : je trancherai avec toi l'emplacement des données et je noterai la licence.

### Utilisateur (11:02:50)

fais la commande !pnpm export:conversation puis commit et push

- **Bash** : `git config user.email && git config user.name && gh auth status 2>&1 | head -8 && git branch --show-current`

<details><summary>Résultat</summary>

```text
[email]
POWLAIR
github.com
  ✓ Logged in to github.com account POWLAIR (/home/paul/.config/gh/hosts.yml)
  - Active account: true
  - Git operations protocol: ssh
  - Token: gho_************************************
  - Token scopes: 'admin:public_key', 'gist', 'project', 'read:org', 'repo', 'workflow'
main
```

</details>

### Claude (11:03:03)

L'identité est bonne (POWLAIR). Je lance l'export, puis la vérification exigée avant tout commit.

- **Bash** : `pnpm export:conversation 2>&1 | tail -15; echo "exit=$?"; git status --short`
