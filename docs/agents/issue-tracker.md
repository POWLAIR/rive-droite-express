# Gestionnaire de tickets : GitHub

Les issues et les specs du dépôt sont des issues GitHub de `POWLAIR/rive-droite-express`. Toutes les opérations passent par le CLI `gh`, connecté au compte **POWLAIR** (vérifier `gh auth status` avant d'écrire).

## Conventions du projet

- Titres et corps d'issue en français ; code et identifiants cités en anglais.
- Une issue = un ticket vertical, rattaché à une brique ou à un ticket commun (voir `docs/conception.md`).
- Branche `<type>/<issue>-<slug>`, une PR par issue avec `Closes #<n>`.
- Aucune mention d'outil d'IA dans les issues ni les PR.

## Opérations

- **Créer une issue** : `gh issue create --title "..." --body "..."`, avec un heredoc pour un corps sur plusieurs lignes.
- **Lire une issue** : `gh issue view <n> --json number,title,body,labels,comments`.
- **Lister les issues** : `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`, avec les filtres `--label` et `--state` utiles.
- **Faire d'une issue une sous-issue** : `gh issue create --parent <parent> ...`, ou `gh issue edit <parent> --add-sub-issue <enfant>` après coup (`gh` 2.94+). `gh` plus ancien : `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<id-base-enfant>` (identifiant de base, comme dans **Blocage** ci-dessous). Sans sous-issues, mettre `Part of #<parent>` en tête du corps de l'enfant.
- **Commenter** : `gh issue comment <n> --body "..."`
- **Ajouter / retirer une étiquette** : `gh issue edit <n> --add-label "..."` / `--remove-label "..."`
- **Fermer** : `gh issue close <n> --comment "..."`

`gh` déduit le dépôt de `git remote -v` quand il tourne dans le clone.

## Les PR comme surface de demandes

**PRs as a request surface: no.** _(Mettre `yes` si le dépôt traite les PR externes comme des demandes ; `/triage` lit ce drapeau.)_

Avec `yes`, les PR suivent les mêmes étiquettes et états que les issues, avec les équivalents `gh pr` :

- **Lire une PR** : `gh pr view <n> --comments` et `gh pr diff <n>` pour le diff.
- **Lister les PR externes à trier** : `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Commenter / étiqueter / fermer** : `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub partage une seule numérotation entre issues et PR : un `#42` nu peut être l'un ou l'autre. Essayer `gh pr view 42`, puis `gh issue view 42`.

## Quand un skill dit « publier dans le gestionnaire de tickets »

Créer une issue GitHub.

## Quand un skill dit « récupérer le ticket concerné »

Le lire comme dans **Lire une issue** ci-dessus.

## Opérations de `/wayfinder`

La **carte** est une issue unique, dont les tickets sont des issues **enfants**.

- **Carte** : une issue étiquetée `wayfinder:map`, qui porte les sections Notes / Décisions prises / Brouillard. `gh issue create --label wayfinder:map`.
- **Ticket enfant** : une issue liée à la carte comme sous-issue GitHub (voir **Faire d'une issue une sous-issue**). Sans sous-issues, ajouter l'enfant à une liste de tâches dans la carte et mettre `Part of #<carte>` en tête de son corps. Étiquettes : `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Une fois pris, le ticket est assigné au développeur qui le mène.
- **Blocage** : les **dépendances natives** de GitHub, visibles dans l'interface. Ajouter un lien avec `gh api --method POST repos/<owner>/<repo>/issues/<enfant>/dependencies/blocked_by -F issue_id=<id-base-bloquant>`, où `<id-base-bloquant>` est l'**identifiant de base** numérique du bloquant (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`), _ni_ le `#numéro` ni le `node_id`. GitHub donne `issue_dependencies_summary.blocked_by` (bloquants ouverts seulement : c'est la condition à jour). Sans dépendances, mettre une ligne `Blocked by: #<n>, #<n>` en tête du corps de l'enfant. Un ticket est débloqué quand tous ses bloquants sont fermés.
- **Front** : lister les enfants ouverts de la carte (`gh issue list --state open`, limité aux sous-issues ou à la liste de tâches de la carte), écarter ceux qui ont un bloquant ouvert (`issue_dependencies_summary.blocked_by > 0`, ou une issue ouverte dans la ligne `Blocked by`) ou un assigné ; le premier dans l'ordre de la carte l'emporte.
- **Prendre** : `gh issue edit <n> --add-assignee @me`, première écriture de la session.
- **Résoudre** : `gh issue comment <n> --body "<réponse>"`, puis `gh issue close <n>`, puis ajouter un pointeur (résumé + lien) aux Décisions prises de la carte.
