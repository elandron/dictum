# ADR-0009 : Découpage du monorepo et sens des dépendances

- **Statut** : Accepté
- **Date** : 2026-12-12
- **Précise** : la structure initiale de l'[ADR-0002](0002-monorepo-pnpm-typescript-node.md)

## Contexte

L'ADR-0002 a créé trois sous-projets : `apps/client`, `apps/server` et `packages/shared`. Avant d'écrire du code, il faut décider où placer la logique de jeu (normalisation, validation, coloration, calcul du jour de jeu), et comment les packages internes sont consommés par les applications.

La logique de jeu est utilisée par le serveur, par le script de construction du dictionnaire (étape 4), et éventuellement par le client. Elle doit pouvoir être testée exhaustivement, sans réseau ni base de données.

## Options envisagées

**Emplacement de la logique de jeu**

1. **Dans `packages/shared`, avec le protocole** : un seul package partagé, mais qui mélange des règles pures et des schémas de messages dépendant de Zod.
2. **Dans un package dédié `packages/game`**, `packages/shared` étant renommé `packages/protocol`.
3. **Dans `apps/server`** : elle devrait alors être dupliquée ou extraite dès que le script du dictionnaire ou le client en aurait besoin.

**Consommation des packages internes**

1. **Packages compilés** vers `dist/` par `tsc` : approche classique, mais une recompilation est nécessaire à chaque modification, avec des références de projet à maintenir.
2. **Packages consommés directement en TypeScript** : chaque package expose ses sources `.ts` ; Vite les compile côté client et Node.js 26 les exécute côté serveur en retirant les annotations de type.

## Décision

**Découpage : option 2.**

| Package             | Contenu                                        | Peut dépendre de                    |
| ------------------- | ---------------------------------------------- | ----------------------------------- |
| `packages/game`     | Règles du jeu, pures                           | Rien                                |
| `packages/protocol` | Messages client–serveur : schémas Zod et types | `game`                              |
| `apps/server`       | Serveur de jeu                                 | `protocol`, `game`                  |
| `apps/client`       | Interface de l'Activité                        | `protocol`, et `game` si nécessaire |

Les dépendances vont toujours dans ce sens, jamais dans l'autre. Le nom `protocol` remplace `shared`, qui aurait vite servi de fourre-tout.

**Consommation : option 2**, avec l'option TypeScript `erasableSyntaxOnly`. Node.js se contente de retirer les annotations de type sans rien compiler : il refuse les constructions qui génèrent du code (`enum`, propriétés de paramètres du constructeur, `namespace`). L'option les fait échouer dès la vérification des types. `allowImportingTsExtensions` permet d'écrire les imports relatifs avec leur extension `.ts`, comme l'exige Node.js.

## Conséquences

- **Les règles de dépendance sont vérifiées automatiquement.** pnpm interdit d'importer un package non déclaré : les dépendances de chaque `package.json` constituent la règle. Le script `scripts/check-boundaries.js`, exécuté par `pnpm check` et par la CI, vérifie en plus que `packages/game` ne déclare aucune dépendance et n'importe que ses propres fichiers.
- Aucune étape de compilation n'est nécessaire en développement : une modification d'un package est immédiatement visible dans les applications.
- Chaque package expose un unique point d'entrée (`src/index.ts`) via le champ `exports` de son `package.json`.
- La maturité de l'exécution directe de TypeScript par Node.js en production sera vérifiée à l'étape 11. Si elle pose problème, le serveur sera regroupé en un seul fichier JavaScript lors de la construction de l'image Docker, sans changer l'organisation des packages.
