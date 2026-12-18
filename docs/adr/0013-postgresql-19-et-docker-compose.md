# ADR-0013 : PostgreSQL 19, exécuté avec Docker Compose en développement

- **Statut** : Accepté
- **Date** : 2026-12-18

## Contexte

Le serveur de jeu a besoin d'une base PostgreSQL en développement, puis en production à partir de l'étape 12. L'environnement local doit se monter en une commande, être identique pour tout contributeur, et utiliser la même version de PostgreSQL que la production.

PostgreSQL 19 est sorti le 19 novembre 2026. PostgreSQL 18, sorti en septembre 2025, a déjà reçu plusieurs versions correctives. Chaque version majeure est maintenue cinq ans, et changer de version majeure demande une opération de migration des données.

## Options envisagées

**Version de PostgreSQL**

1. **PostgreSQL 18** : la plus éprouvée, mais il faudra changer de version majeure un an plus tôt.
2. **PostgreSQL 19** : la plus récente. Encore jeune aujourd'hui, elle aura reçu plusieurs versions correctives d'ici la mise en production (prévue en avril 2027).

**Exécution en développement**

1. **PostgreSQL installé directement dans WSL** : pas de Docker, mais une installation propre à chaque poste, difficile à reproduire.
2. **Docker Compose** : une configuration versionnée dans le dépôt, la même image que celle qui pourra servir en production.

## Décision

- **PostgreSQL 19**, en développement comme en production. Le projet n'utilise aucune fonctionnalité propre à une version récente : le choix vise la durée de maintenance et évite une migration de version majeure pendant la vie du projet. Le développement des mois à venir sert aussi de période de rodage avant la mise en production.
- **Docker Compose** en développement, avec l'image officielle `postgres:19-alpine`, décrite dans `compose.yaml` à la racine du dépôt.

## Conséquences

- L'environnement local se gère avec quatre commandes : `pnpm db:up`, `db:down`, `db:reset` et `db:psql`.
- Docker devient un prérequis du développement, documenté dans le README.
- Le port de PostgreSQL n'est exposé que sur la machine locale (`127.0.0.1`), jamais sur le réseau, même en développement.
- Les identifiants de développement sont lus dans un fichier `.env` non versionné, à partir du modèle `.env.example`. Le démarrage échoue avec un message explicite si le mot de passe n'est pas défini.
- L'image est désignée par sa version majeure (`19-alpine`) en développement, pour recevoir automatiquement les versions correctives. La production épinglera une version exacte (étape 12).
- La CI vérifie que `compose.yaml` est valide.
- Si une anomalie bloquante de PostgreSQL 19 apparaît avant la mise en production, le retour à PostgreSQL 18 sera consigné dans un nouvel ADR.
