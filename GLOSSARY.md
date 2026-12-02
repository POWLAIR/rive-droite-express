# Glossaire — Rive Droite Express

Vocabulaire du projet : la livraison à vélo cargo en moins de deux heures, et la méthode de comparaison des algorithmes. La fiche de cadrage fait foi ; ce glossaire en fixe les mots.

## Livraison

**Dépôt** :
Lieu unique d'où partent et où reviennent tous les coursiers, au carrefour le plus proche de la place Stalingrad (La Bastide).
_Éviter_ : entrepôt, hub, point de départ du coursier

**Commande** :
Demande de livraison passée en ligne, avec une saisie d'adresse, une heure limite, un volume en litres et un montant en euros.

**Heure limite** :
Heure de passage de la commande plus deux heures. Elle se tient toujours : c'est une contrainte, pas un objectif.
_Éviter_ : échéance, deadline

**Coursier** :
Livreur à vélo cargo, rattaché au dépôt, avec une caisse.
_Éviter_ : livreur, vélo

**Caisse** :
Contenant du vélo cargo, de capacité fixe en litres (100, 150 ou 200 L).
_Éviter_ : coffre, sac

**Tournée** :
Trajet d'un coursier : dépôt, puis ses livraisons dans l'ordre, puis retour au dépôt.

**Tournée en cours** :
Tournée qu'un coursier prépare au dépôt et qui n'est pas encore partie. C'est elle qui reçoit une nouvelle commande, car un colis ne peut pas rejoindre un coursier déjà parti.
_Éviter_ : tournée en route, arrêts restants

**Départ** :
Moment où un coursier quitte le dépôt. Il part à la première de trois conditions : sa caisse ne peut plus prendre la commande suivante ; attendre davantage ferait rater l'heure limite d'une commande déjà chargée ; 15 minutes ont passé depuis sa première commande chargée.

**Chargement** :
Choix, au retour d'un coursier, des commandes qui monteront dans sa caisse à son départ suivant, quand elle ne peut pas tout prendre.

**Commande urgente** :
Commande qui ne tiendrait pas son heure limite avec un départ de plus. Elle est chargée d'office.

**Remise en file** :
Retour en file d'attente d'une commande qu'aucun des cinq coursiers proposés n'a pu prendre. Elle garde son heure limite.

**Refus** :
Commande qu'on ne peut plus livrer à temps : même un départ immédiat, seule dans la caisse, ne tiendrait plus son heure limite.
_Éviter_ : échec, annulation

**Trop loin** :
Commande dont l'heure limite est intenable dès son arrivée, même avec un départ immédiat. Comptée à part, pas dans les refus.

**Heure de pointe** :
L'heure la plus chargée de la journée, de 18 h à 19 h.
_Éviter_ : pic (sauf à l'oral)

## Adresses

**Référentiel** :
Liste officielle des adresses, fournie par le dépôt du cours, en lecture seule.

**Adresse** :
Entrée du référentiel : un numéro, une voie, une commune et le carrefour le plus proche.

**Saisie** :
Adresse telle que le client l'a tapée, fautes comprises.
_Éviter_ : adresse tapée, requête

**Rattacher** :
Associer une saisie à une seule adresse du référentiel.
_Éviter_ : géocoder, matcher, retrouver

**Adresse non rattachée** :
Saisie qu'on ne rattache à aucune adresse : inexistante, trop de fautes, ou plusieurs adresses à égalité. La commande est comptée à part, pas dans les refus.
_Éviter_ : adresse introuvable, adresse invalide

## Réseau routier

**Carrefour** :
Point du réseau routier où des tronçons se rejoignent. On dit « nœud » quand on parle des algorithmes.
_Éviter_ : intersection, sommet

**Tronçon** :
Portion de route orientée entre deux carrefours, avec une longueur et un temps de parcours, ouverte ou non au vélo cargo.
_Éviter_ : arc, rue

**Temps de trajet** :
Temps minimal à vélo cargo pour aller d'un carrefour à un autre.

**Injoignable** :
Se dit d'un carrefour qu'aucun chemin ne relie au carrefour de départ ; son temps de trajet est infini.

**Nœud fixé** :
Carrefour dont l'algorithme de plus court chemin connaît déjà le temps définitif. Leur nombre mesure le travail d'une requête.

**Plus grande composante fortement connexe** :
Le plus grand ensemble de carrefours d'un disque qui se joignent tous, dans les deux sens, par des tronçons ouverts au vélo cargo. On ne garde qu'elle, et les adresses dont le carrefour le plus proche en fait partie.

## Mesure

**Brique** :
Fonction de l'application relevant d'une famille d'algorithmes : retrouver, ordonner et prioriser, parcourir un réseau, optimiser sous contrainte.

**Approche** :
Une façon de réaliser une brique, comparée aux autres par la mesure.
_Éviter_ : solution, implémentation

**Échelle** :
Un des trois niveaux de mesure, défini par un territoire et un volume : petite (disque de 2 km, heure de pointe), moyenne (disque de 6 km, une journée), grande (toute la métropole, une journée de soldes).
_Éviter_ : taille, niveau

**Disque** :
Partie du référentiel et du réseau à moins d'un rayon donné du dépôt.

**Flux nominal** :
Débit de commandes du cahier des charges pour une échelle : la journée entière, profil de l'heure de pointe compris, aux échelles moyenne et grande ; l'heure de pointe seule à la petite.

**Seuil** :
Débit de commandes à partir duquel plus de 1 % des commandes de l'heure la plus chargée sont refusées. C'est la réponse à la question de la fondatrice.
_Éviter_ : point de rupture, capacité ; et « seuil » pour un temps en millisecondes, qui est un critère d'acceptation

**Critère d'acceptation** :
Condition chiffrée qu'une approche doit remplir pour une brique, par exemple un p95 en millisecondes.

**Régime saturé** :
Situation où la file d'attente dépasse ce que les caisses des coursiers au dépôt peuvent prendre ; le chargement doit alors choisir. Sinon, on parle de régime normal.

**Tranche de distance** :
Classe de distance au dépôt où l'on compte les refus : 0-3, 3-6, 6-9, 9 km et plus.

**p95** :
Temps sous lequel passent 95 requêtes sur 100.

**Prédiction** :
Résultat attendu d'une mesure, écrit dans la fiche de cadrage avant de mesurer.

**Graine** :
Valeur de départ du générateur pseudo-aléatoire : même graine, mêmes données. La nôtre est 2026.

**Cas limite** :
Donnée rare qui fait échouer un code naïf.

**Instance de référence** :
Jeu de données d'une brique assez petit pour être résolu à la main, livré avec ses résultats attendus.

**ADR** :
Page qui dit la décision prise pour une brique : approches comparées, prédiction, mesure qui tranche, limites.

**POC** :
Première version de bout en bout, sans chercher à être rapide ni propre.

**Journal IA** :
Par brique, ce qui a été demandé à l'IA, gardé, rejeté, et une erreur de l'IA trouvée.
