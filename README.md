# Dictum

Jeu de mots quotidien multijoueur, en Activité Discord.

Chaque jour, un mot français de 5 à 10 lettres est à deviner en 6 essais, le même pour tout le monde. Dans un salon Discord, chacun suit en direct la progression de ses amis (les couleurs, jamais les lettres), puis compare son résultat au classement du jour.

> **Statut** : en développement. Phase 1, étape 3 : logique de jeu. Avancement détaillé dans la [feuille de route](docs/feuille-de-route-phase-1.md).

## Documentation

| Document                                                       | Contenu                                                                           |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [Règles du jeu](docs/regles-du-jeu.md)                         | Cahier des charges de la jouabilité                                               |
| [Feuille de route — phase 1](docs/feuille-de-route-phase-1.md) | Étapes du projet, outils et avancement                                            |
| [Architecture](docs/architecture.md)                           | Contexte, conteneurs et composants du système, répartition de l'état, déploiement |
| [Protocole](docs/protocole.md)                                 | Messages, erreurs et règles d'échange entre le client et le serveur               |
| [Modèle de données](docs/modele-de-donnees.md)                 | Tables, contraintes et requêtes clés de la base PostgreSQL                        |
| [Prototype Discord](docs/prototype-discord.md)                 | Mesures et conclusions sur le fonctionnement des Activités Discord                |
| [Décisions d'architecture](docs/adr/README.md)                 | Les ADR : chaque choix structurant et sa justification                            |
| [Contribuer](CONTRIBUTING.md)                                  | Flux de travail et conventions                                                    |
| [Sécurité](SECURITY.md)                                        | Signaler une vulnérabilité                                                        |

## Structure du dépôt

| Dossier             | Contenu                                             |
| ------------------- | --------------------------------------------------- |
| `apps/client`       | Interface de l'Activité Discord                     |
| `apps/server`       | Serveur de jeu : règles, persistance et temps réel  |
| `packages/game`     | Règles du jeu, sans aucune dépendance               |
| `packages/protocol` | Messages échangés entre le client et le serveur     |
| `scripts`           | Scripts de vérification du dépôt                    |
| `docs`              | Documentation du projet et décisions d'architecture |

## Prérequis

- Linux, macOS ou Windows avec WSL2 (le dépôt doit être dans le système de fichiers Linux)
- Node.js 26 (version figée dans `.nvmrc`)
- pnpm, via Corepack : `npm install -g corepack && corepack enable`
- Docker avec Docker Compose (Docker Engine dans WSL, ou Docker Desktop avec l'intégration WSL)

## Démarrage

```bash
cp .env.example .env   # identifiants de développement local
pnpm install           # installe les dépendances et les hooks Git
pnpm db:up             # démarre PostgreSQL et attend qu'il soit prêt
pnpm check             # formatage, lint, types, règles de dépendance et tests, comme la CI
```

| Commande        | Effet                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| `pnpm db:up`    | Démarre PostgreSQL en arrière-plan et attend qu'il accepte les connexions |
| `pnpm db:down`  | Arrête PostgreSQL, en conservant les données                              |
| `pnpm db:reset` | Supprime toutes les données locales et redémarre une base vide            |
| `pnpm db:psql`  | Ouvre une console SQL sur la base locale                                  |

Les commandes de développement de l'application seront ajoutées au fil des étapes.

## Licence

Dictum est distribué sous licence [GNU AGPL-3.0](LICENSE).
