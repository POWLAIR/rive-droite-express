# Docs de domaine

Comment les skills d'ingénierie lisent la documentation de domaine du dépôt avant d'explorer le code.

## Avant d'explorer, lire

- **`GLOSSARY.md`** à la racine : le vocabulaire du projet.
- **`adr/`** à la racine : les ADR qui touchent la zone où l'on va travailler (un par brique, gabarit `adr/0000-template.md`). Le dépôt n'a **pas** de `docs/adr/` : la structure du dépôt est imposée par le cours, et les ADR vivent dans `adr/` seulement.
- **`FICHE_DE_CADRAGE.md`** fait foi ; `docs/conception.md` la résume pour le développement. En cas d'écart, la fiche l'emporte.

Si l'un de ces fichiers manque, **continuer sans le signaler** et ne pas proposer de le créer d'avance. Le skill `/domain-modeling` (atteint via `/grill-with-docs` et `/improve-codebase-architecture`) les crée au fil de l'eau, quand un terme ou une décision est vraiment tranché.

## Structure

Un seul contexte :

```
/
├── FICHE_DE_CADRAGE.md
├── GLOSSARY.md
├── adr/
│   ├── 0000-template.md
│   └── 0001-typescript-node.md
├── docs/conception.md
└── src/
    ├── types.ts
    ├── 01-address-matching/
    ├── 02-order-assignment/
    ├── 03-travel-time/
    └── 04-route-insertion/
```

Les dossiers de brique sous `src/` ne sont pas des contextes séparés : pas de `GLOSSARY.md` ni d'`adr/` par brique.

## Employer le vocabulaire du glossaire

Quand une sortie nomme un concept du domaine (titre d'issue, proposition de refactor, hypothèse, nom de test), employer le terme tel que `GLOSSARY.md` le définit. Ne pas glisser vers les synonymes que le glossaire écarte.

Si le concept manque au glossaire, c'est un signal : soit on invente un langage que le projet n'emploie pas (à reconsidérer), soit il y a un vrai trou (à noter pour `/domain-modeling`).

## Signaler les conflits avec un ADR

Si une sortie contredit un ADR existant, le dire explicitement au lieu de passer outre :

> _Contredit l'ADR 0001 (TypeScript + Node), mais mérite d'être rouvert parce que…_
