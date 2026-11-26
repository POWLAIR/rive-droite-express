---
name: docker-compose
description: Gère les services Docker Compose d'un projet — démarrer, arrêter, logs, commandes dans le bon conteneur. À utiliser quand un projet tourne sous Docker Compose et qu'il faut y lancer une commande, des tests ou consulter des logs.
---

# Docker Compose

1. **Repérer** : `compose.yaml`, `docker-compose.yml` et leurs surcharges (`*.override.yml`). Liste les services avec `docker compose config --services`, leur état avec `docker compose ps`.
2. **Choisir le service** qui contient le code concerné (souvent `app`, `web` ou `api`). Vérifie son `working_dir` dans `docker compose config` avant d'y lancer une commande.
3. **Lancer** : `docker compose exec <service> <commande>` si le service tourne, `docker compose run --rm <service> <commande>` sinon. Les commandes du projet (tests, migrations, gestionnaire de paquets) passent par le conteneur quand le projet l'exige.
4. **Observer** : `docker compose logs --tail 100 <service>` ; ajoute `-f` seulement pour suivre un démarrage.
5. **Prudence** : jamais `docker compose down -v`, `docker volume rm` ni `docker system prune` sans accord explicite, car ils effacent des données. Pour repartir de zéro, propose la commande et attends.
