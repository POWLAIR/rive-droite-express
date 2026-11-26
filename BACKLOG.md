# Backlog

Deux personnes, tickets verticaux : chaque brique a un responsable et se développe, se teste et se mesure sans attendre l'autre. Un ticket est fini quand son test passe, que son responsable l'explique sans l'IA et que le journal IA est à jour.

| Responsable | Briques proposées |
| --- | --- |
| A | 1 Rattacher l'adresse, 2 Attribuer la commande |
| B | 3 Calculer un temps de trajet, 4 Insérer et charger |

Le générateur de données (`bench/`) est écrit une fois, en commun, en premier : c'est le seul point partagé.

## Sprint 1 — jusqu'au 2 décembre

| Ticket | Brique | Qui | Fini quand |
| --- | --- | --- | --- |
| Récupérer adresses et réseau routier du dépôt du cours | commun | A | fichiers lisibles depuis `bench/` |
| Générateur à graine fixe (`generate <graine> <échelle>`) | commun | B | deux lancements, mêmes empreintes sha1 |
| Instance de référence + test + brute force Levenshtein | 1 | A | test de référence vert |
| Instance de référence + test + file triée simple | 2 | A | test de référence vert |
| Instance de référence + test + Dijkstra simple | 3 | B | test de référence vert |
| Instance de référence + test + insertion au meilleur endroit | 4 | B | test de référence vert |

## Sprints suivants

À planifier au début de chaque séance.
