# Contribuer à Dictum

Ce document décrit la manière de travailler sur le projet. Les raisons de ces choix sont détaillées dans l'[ADR-0006](docs/adr/0006-flux-de-travail-git.md).

## Mise en place

Voir les prérequis du [README](README.md), puis :

```bash
pnpm install   # installe aussi les hooks Git
pnpm check     # lance tous les contrôles de la CI en local
```

## Flux de travail

1. **Une issue par tâche**, créée à partir d'un modèle et rattachée au jalon du bloc en cours.
2. **Une branche par issue**, créée depuis `main` et nommée `<type>/<n° d'issue>-<description>`, par exemple `feat/12-coloration-des-lettres`.
3. **Des commits au format [Conventional Commits](https://www.conventionalcommits.org/fr/)** : `<type>: <description à l'infinitif>`. Types courants : `feat`, `fix`, `docs`, `test`, `refactor`, `build`, `ci`, `chore`. Les commits doivent être signés.
4. **Une pull request** vers `main`, dont la description contient `Closes #<n°>` et dont la checklist est remplie.
5. **Fusion par squash** une fois la CI verte. Le titre de la PR, au format Conventional Commits, devient l'unique commit sur `main`.

## Tests

Les principes sont fixés par l'[ADR-0014](docs/adr/0014-strategie-de-test.md).

- Les tests sont placés à côté du code, dans des fichiers `*.test.ts`, et importent explicitement `describe`, `it` et `expect` depuis `vitest`.
- Les invariants des règles du jeu sont vérifiés par des tests de propriétés avec fast-check : `import * as fc from "fast-check"`, et `await fc.assert(…)` dans un test `async`.
- `packages/game` est couvert à 100 % (lignes et branches). `pnpm test:coverage` affiche la couverture et produit un rapport détaillé dans `coverage/index.html`.
- Les fonctions de `packages/game` ne lisent jamais l'heure courante : elle leur est passée en paramètre ([ADR-0015](docs/adr/0015-temporal-pour-les-dates.md)).

## Documentation

- Toute décision structurante est consignée dans un [ADR](docs/adr/README.md), dans la même pull request que le changement qu'elle justifie.
- Les documents de [`docs/`](docs/) font référence. Ils sont mis à jour dans la même pull request que le code qu'ils décrivent.

## Sécurité

Pour signaler une vulnérabilité, voir [SECURITY.md](SECURITY.md).
