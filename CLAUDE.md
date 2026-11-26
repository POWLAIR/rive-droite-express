# Rive Droite Express

Application de livraison en moins de deux heures pour la start-up fictive Rive Droite Express (sujet 2 du rendu 2 d'algorithmie comparative, EFREI Bordeaux). Quatre briques (rattacher l'adresse, attribuer la commande, calculer un temps de trajet, insérer et charger), chacune comparant au moins deux approches par la mesure, avec un ADR par brique.

**Conception complète : @docs/conception.md** — à relire avant toute fonctionnalité. En cas de doute entre le code et la conception, demander.

## Structure

```
<dossier>/   <rôle>
```

## Commandes

```bash
<commande>   # <ce qu'elle fait> ; la vérification complète doit passer avant tout commit
```

## Règles non négociables

- <règle métier ou technique qui ne se discute pas>

<!-- dogu:claude-md -->
## Conventions

- Code et identifiants en anglais ; doc, commits et issues en français.
- Compte GitHub : **POWLAIR**. Commits, push et PR se font avec ce compte : identité git locale `POWLAIR <114736502+POWLAIR@users.noreply.github.com>`, jamais l'adresse du `~/.gitconfig` global. Vérifier `git config user.email` et `gh auth status` avant de pousser.
- Branches `<type>/<issue>-<slug>`, Conventional Commits en français, une PR par issue avec `Closes #N`.
<!-- /dogu:claude-md -->

## Phase en cours

Phase 1 — Socle : dépôt public, outillage Claude, squelette src/ bench/ tests/ adr/ et fiche de cadrage. Critère de fin : dépôt poussé avec FICHE_DE_CADRAGE.md (ven. 27 nov. 2026).
