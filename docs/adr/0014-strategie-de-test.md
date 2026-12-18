# ADR-0014 : Stratégie de test

- **Statut** : Accepté
- **Date** : 2026-12-18
- **Précise** : l'[ADR-0004](0004-outillage-qualite-et-ci.md)

## Contexte

L'ADR-0004 a retenu Vitest. Avant d'écrire le premier code métier (`packages/game`), il faut fixer l'organisation des tests, la façon de les écrire et le niveau d'exigence imposé par la CI. Les règles du jeu sont le cœur du projet : une erreur de coloration ou de calcul du jour de jeu fausserait chaque partie.

## Options envisagées

- **Organisation** : une configuration Vitest par package, ou une configuration racine qui déclare chaque package comme projet.
- **Emplacement des tests** : dans un dossier séparé, ou à côté du code qu'ils testent.
- **Nature des tests** : uniquement des exemples choisis, ou des exemples complétés par des tests de propriétés, qui vérifient des invariants sur un grand nombre de cas générés aléatoirement.
- **Couverture** : non mesurée, mesurée sans seuil, ou mesurée avec un seuil bloquant.

## Décision

- **Une configuration racine** (`vitest.config.js`) déclare chaque package de `packages/` comme projet Vitest. `pnpm test` lance tous les tests ; `pnpm test:coverage` les lance avec la mesure de couverture.
- **Les tests sont placés à côté du code**, dans des fichiers `*.test.ts`. Ils importent explicitement les fonctions de Vitest (`describe`, `it`, `expect`), sans variables globales.
- **Exemples et propriétés** : les règles sont testées par des exemples tirés des règles du jeu, et leurs invariants par des tests de propriétés avec **fast-check**, déclaré comme dépendance de développement du package qui l'utilise. Depuis sa version 5, fast-check s'importe par espace de noms (`import * as fc from "fast-check"`), et `fc.assert` renvoie une promesse qui **doit être attendue** : sans `await`, une propriété fausse ne ferait pas échouer le test. La règle ESLint `no-floating-promises` le vérifie.
- **Couverture mesurée par V8**, avec un **seuil de 100 %** (lignes, branches, fonctions, instructions) sur `packages/game`, bloquant en local (`pnpm check`) comme en CI. Les seuils des autres packages seront fixés quand ils contiendront du code.
- **Développement piloté par les tests** pour `packages/game` : les commits d'une branche montrent le test qui échoue avant l'implémentation qui le fait passer.

## Conséquences

- Le contrôle des frontières (ADR-0009) ignore les fichiers `*.test.ts`, qui ne font pas partie du code livré et peuvent importer leurs outils de test. Le code de `packages/game` reste sans dépendance d'exécution.
- Un seuil de 100 % rend chaque branche non testée visible immédiatement. En contrepartie, du code inutile ou mort ne peut pas rester dans le package : c'est voulu.
- La CI exécute `pnpm test:coverage`. Le rapport détaillé (`coverage/index.html`) est produit en local, et n'est pas versionné.
- Le seuil de couverture mesure ce qui est exécuté, pas ce qui est vérifié : il complète la relecture des tests, il ne la remplace pas.
