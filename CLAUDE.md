# Rive Droite Express

Application de livraison en moins de deux heures pour la start-up fictive Rive Droite Express (sujet 2 du rendu 2 d'algorithmie comparative, EFREI Bordeaux). Quatre briques (rattacher l'adresse, attribuer la commande, calculer un temps de trajet, insérer et charger), chacune comparant au moins deux approches par la mesure, avec un ADR par brique.

**Conception complète : @docs/conception.md** — à relire avant toute fonctionnalité. **`FICHE_DE_CADRAGE.md` fait foi** : en cas d'écart, on corrige les autres fichiers ; si la fiche est ambiguë, ou en cas de doute entre le code et la conception, demander. Vocabulaire : `GLOSSARY.md`.

## Structure

```
src/types.ts               types de domaine et interface de chaque brique, partagés
src/01-address-matching/   brique 1 (Lenny)
src/02-order-assignment/   brique 2 (Lenny)
src/03-travel-time/        brique 3 (Paul)
src/04-route-insertion/    brique 4 (Paul)
bench/                     générateur de données, banc de mesure et résultats
tests/                     instances de référence de chaque brique
adr/                       un ADR par brique, gabarit 0000-template.md
data/                      données générées, non versionnées
ressource/                 matériel du cours, lecture seule
conversations-ia/          exports des sessions IA
```

## Commandes

```bash
pnpm check                         # lint + typecheck + tests ; doit passer avant tout commit
pnpm generate <graine> <échelle>   # données dans data/<échelle>/ (petite | moyenne | grande)
docker compose up -d db            # PostgreSQL, seulement pour pg_trgm (brique 1)
pnpm export:conversation           # rapport de session dans conversations-ia/, après commit et push
```

## Règles non négociables

- La prédiction s'écrit dans `FICHE_DE_CADRAGE.md` avant toute mesure.
- Rien n'est commité tant que son responsable ne sait pas l'expliquer sans l'IA.
- Les heures limites sont une contrainte dure : une tournée qui en rate une est invalide, jamais « un peu moins bonne ».
- Graine 2026 partout ; aucun aléa sans graine (ni `Math.random()` ni l'heure).
- Un carrefour injoignable a un temps de trajet `Infinity` ; le banc l'écrit « injoignable » dans ses résultats.
- Égalités départagées par l'identifiant (après l'heure limite pour les commandes, l'heure de retour pour les coursiers).
- Temps : entier en secondes depuis minuit du jour simulé, dans le code et le JSON. La brique 3 calcule en millisecondes en interne, et rend des secondes entières.
- Ne jamais modifier `ressource/`.

<!-- dogu:claude-md -->
## Conventions

- Code et identifiants en anglais ; doc, commits et issues en français.
- Compte GitHub : **POWLAIR**. Commits, push et PR se font avec ce compte : identité git locale `POWLAIR <114736502+POWLAIR@users.noreply.github.com>`, jamais l'adresse du `~/.gitconfig` global. Vérifier `git config user.email` et `gh auth status` avant de pousser.
- Branches `<type>/<issue>-<slug>`, Conventional Commits en français, une PR par issue avec `Closes #N`.
<!-- /dogu:claude-md -->

## Phase en cours

Phase 2 — POC : sprint 1 de la fiche (§5) : données du cours, disques, interfaces figées, générateur, instance de référence et première approche par brique. Critère de fin : `generate` + tests de référence verts, POC bout en bout à la petite échelle (déc.-janv.).

## Agent skills

### Issue tracker

Issues GitHub de `POWLAIR/rive-droite-express`, via le CLI `gh` (compte POWLAIR). Voir `docs/agents/issue-tracker.md`.

### Triage labels

Les cinq étiquettes par défaut : `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Voir `docs/agents/triage-labels.md`.

### Domain docs

Un seul contexte : `GLOSSARY.md` et `adr/` à la racine. Voir `docs/agents/domain.md`.
