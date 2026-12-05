# ADR-0004 : Outillage qualité et intégration continue

- **Statut** : Accepté
- **Date** : 2026-12-05

## Contexte

Le code doit rester homogène, lisible et vérifié automatiquement dès le premier fichier. Les contrôles doivent s'exécuter à deux niveaux : sur le poste, pour corriger tôt, et dans la CI, pour qu'aucun changement non conforme n'atteigne `main`.

## Options envisagées

- **Lint** : ESLint avec typescript-eslint, ou Oxlint (plus rapide, mais moins répandu et moins riche en règles fondées sur les types).
- **Formatage** : Prettier, ou le formateur intégré à un outil tout-en-un comme Biome.
- **Hooks Git** : Husky ou Lefthook.
- **Tests** : Vitest ou Jest.
- **CI** : GitHub Actions, ou un service externe.

## Décision

- **ESLint** avec **typescript-eslint**, profils `strictTypeChecked` et `stylisticTypeChecked`, qui s'appuient sur l'analyse des types pour détecter des erreurs réelles (promesses non attendues, conditions toujours vraies…). C'est le standard le plus répandu.
- **Prettier** pour le formatage, avec `eslint-config-prettier` pour éviter tout conflit entre les deux outils.
- **Lefthook** pour les hooks Git : un seul fichier de configuration lisible, et il ne traite que les fichiers concernés par le commit.
- **commitlint** avec la convention Conventional Commits, vérifiée à chaque commit.
- **Vitest** pour les tests : rapide, compatible TypeScript sans configuration, et cohérent avec Vite côté client.
- **GitHub Actions** pour la CI : intégrée au dépôt, gratuite pour un dépôt public. Le workflow vérifie le formatage, le lint, les types et les tests à chaque pull request et à chaque push sur `main`.
- Une configuration TypeScript commune (`tsconfig.base.json`), en mode strict avec des options supplémentaires (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`…), dont hériteront les sous-projets.
- Des réglages VS Code partagés, pour formater et corriger à l'enregistrement.

## Conséquences

- Un commit mal formaté ou dont le message ne respecte pas la convention est refusé localement.
- La CI devient une condition de fusion des pull requests, configurée dans les règles de protection de `main`.
- La commande `pnpm check` reproduit localement l'ensemble des contrôles de la CI.
- Les actions GitHub sont référencées par version majeure. Les épingler par empreinte de commit renforcerait la sécurité : à envisager quand Dependabot sera en place.
