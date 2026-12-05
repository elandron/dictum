# Dictum

Jeu de mots quotidien multijoueur, en Activité Discord.

Chaque jour, un mot français de 5 à 10 lettres est à deviner en 6 essais, le même pour tout le monde. Dans un salon Discord, chacun suit en direct la progression de ses amis (les couleurs, jamais les lettres), puis compare son résultat au classement du jour.

> **Statut** : en développement. Phase 1, étape 1 : fondations du dépôt.

## Structure du dépôt

| Dossier           | Contenu                                                   |
| ----------------- | --------------------------------------------------------- |
| `apps/client`     | Interface de l'Activité Discord                           |
| `apps/server`     | Serveur de jeu : règles, persistance et temps réel        |
| `packages/shared` | Types et protocole partagés entre le client et le serveur |
| `docs/adr`        | Décisions d'architecture (ADR)                            |

## Prérequis

- Linux, macOS ou Windows avec WSL2 (le dépôt doit être dans le système de fichiers Linux)
- Node.js 26 (version figée dans `.nvmrc`)
- pnpm, via Corepack : `npm install -g corepack && corepack enable`

## Démarrage

```bash
pnpm install
```

Les commandes de développement seront ajoutées au fil des étapes.

## Décisions d'architecture

Chaque choix structurant est documenté dans [`docs/adr`](docs/adr/README.md).

## Licence

Dictum est distribué sous licence [GNU AGPL-3.0](LICENSE).
