# Journal IA

Par brique : ce qui a été demandé à l'IA, ce qui a été gardé, ce qui a été rejeté, une erreur de l'IA trouvée par l'équipe. Les conversations complètes sont dans `conversations-ia/` (générées par `pnpm export:conversation`).

## Commun (socle et cadrage)

> Brouillon rédigé avec l'IA à partir des exports du 26 novembre, à relire et corriger par l'équipe.

### 26 nov. — mise en place du dépôt (`2026-11-26-depot-rive-droite-express-ce0efb80.md`)

- Demandé : mettre en place le dépôt et l'outillage Claude avec dogu à partir de `ressource/`, le pousser en public, et un rapport d'usage par conversation.
- Gardé : la stack (TypeScript, Node 20, pnpm, Vitest, Biome, PostgreSQL sous Docker, ADR 0001), la conception, le glossaire, le squelette du dépôt, le plan dogu et le script `export-conversation.mjs` avec l'option `EXPORT_REDACT`.
- Rejeté : garder `ressource/` hors du dépôt public. Nous l'avons poussé avec le reste.
- Erreur de l'IA trouvée : le premier masquage des noms dans l'export retirait les lignes après coup. Au lancement suivant de `pnpm export:conversation`, 9 lignes sont revenues. Corrigé par l'option `EXPORT_REDACT`.

### 26 nov. — questionnement des briques (`2026-11-26-briques-algorithmiques-rive-droite-express-330fe034.md`)

- Demandé : nous pousser à justifier nos choix du §4 de la fiche, sans proposer d'autres choix, puis une synthèse au format de la fiche, montrée avant d'écrire.
- Gardé : les chiffres du support J6 (229 329 adresses, 46 565 carrefours, matrice de 16,2 Go), le bloc « Comment on mesure la promesse », les tickets « Découper les disques » et « Figer les interfaces », l'abandon de la prédiction pg_trgm et du « 80 % » de la brique 3.
- Rejeté : la question sur le vol d'oiseau au §7, inutile puisque les briques 3 et 4 ont le même responsable. Remplacée par la question sur la licence.
- Erreur de l'IA trouvée : l'IA avait recommandé 20 % des commandes au pic à toutes les échelles. Cela contredit le cahier des charges, où la petite échelle est l'heure de pointe elle-même (600 commandes en une heure). Corrigé dans la synthèse.

### 26 nov. — répartition des briques (`2026-11-26-relire-fiche-cadrage-phase1-fbb4e20d.md`)

- Demandé : reporter la répartition (Lenny : briques 1 et 2 ; Paul : briques 3 et 4) dans la fiche et la conception.
- Gardé : la répartition dans la fiche, la conception et les tickets du sprint 1.
- Rejeté : exporter avant le commit. Nous exportons après le commit et le push.
- Erreur de l'IA trouvée : rien de visible.

### 2 déc. — remise en phase avec la fiche

- Demandé : aligner conception, glossaire, backlog, CLAUDE.md, README et ADR sur la fiche de cadrage, puis proposer les interfaces partagées.
- Gardé : …
- Rejeté : …
- Erreur de l'IA trouvée : …

## Brique 1 — Rattacher l'adresse

## Brique 2 — Attribuer la commande

## Brique 3 — Calculer un temps de trajet

## Brique 4 — Insérer et charger
