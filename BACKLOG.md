# Backlog

Deux personnes, tickets verticaux : chaque brique a un responsable et se développe, se teste et se mesure sans attendre l'autre. Un ticket est fini quand son test passe, que son responsable l'explique sans l'IA et que le journal IA est à jour.

| Responsable | Briques |
| --- | --- |
| Lenny JEAN-BAPTISTE | 1 Rattacher l'adresse, 2 Attribuer la commande |
| Paul CLAVERIE | 3 Calculer un temps de trajet, 4 Insérer et charger |

Points partagés, faits en commun et en premier : les données du cours, le découpage des disques, les interfaces de `src/types.ts` et le générateur de données (`bench/`).

## Sprint 1 — jusqu'au 2 décembre

Recopié de la fiche de cadrage §5, qui fait foi.

| Ticket | Brique | Qui | Fini quand |
| --- | --- | --- | --- |
| Récupérer adresses et réseau routier du dépôt du cours | commun | Lenny | fichiers lisibles depuis `bench/` |
| Découper les disques de 2 et 6 km autour du dépôt (plus grande composante fortement connexe) | commun | Paul | nombres d'adresses, de carrefours et de couples (voie, commune) reportés dans la fiche |
| Figer les interfaces partagées (Address, TravelTime ; `Infinity` pour un point injoignable) | commun | les deux | interfaces commitées, relues par les deux |
| Générateur à graine fixe (`generate <graine> <échelle>`) | commun | Paul | deux lancements, mêmes empreintes sha1 ; volumes et cas limites vérifiés sur la petite échelle |
| Instance de référence + test + force brute Levenshtein | 1 | Lenny | test de référence vert |
| Instance de référence + test + file triée simple | 2 | Lenny | test de référence vert |
| Instance de référence + test + Dijkstra simple | 3 | Paul | test de référence vert |
| Instance de référence + test + insertion au meilleur endroit | 4 | Paul | test de référence vert |

## Sprints suivants

À planifier au début de chaque séance.
