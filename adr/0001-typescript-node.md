# 0001 — TypeScript sur Node, PostgreSQL pour pg_trgm

- Date : 2026-11-26
- Statut : accepté
- Brique : commun

Le langage est libre selon le cahier des charges. Choix : TypeScript sur Node 20+, tests Vitest, PostgreSQL via Docker pour l'approche pg_trgm.

Alternatives écartées : Python (trop lent pour comparer proprement des algorithmes au p95), Rust (coût d'apprentissage trop élevé pour deux personnes sur trois mois).

Conséquence : les mesures reflètent un runtime JIT ; on mesure après échauffement et on le note dans chaque ADR de brique.
