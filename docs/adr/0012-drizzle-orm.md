# ADR-0012 : Accéder à PostgreSQL avec Drizzle ORM 0.45

- **Statut** : Accepté
- **Date** : 2026-12-18

## Contexte

Le serveur de jeu doit lire et écrire dans PostgreSQL, et faire évoluer le schéma par des migrations versionnées. L'outil retenu doit rester compatible avec l'exécution directe de TypeScript par Node.js, sans étape de compilation en développement ([ADR-0009](0009-decoupage-du-monorepo.md)), et laisser le SQL lisible : le [modèle de données](../modele-de-donnees.md) repose sur des contraintes et des requêtes que l'on doit pouvoir expliquer.

En décembre 2026, la situation des deux candidats est la suivante :

- **Prisma 7** est stable, avec un client désormais entièrement écrit en TypeScript. Il reste fondé sur un langage de schéma propre et sur une étape de génération de code (`prisma generate`).
- **Drizzle** a pour version stable la 0.45. Sa version 1.0 est en phase de release candidate, avec des changements incompatibles encore introduits d'une RC à l'autre.

## Options envisagées

1. **Drizzle 0.45**, version stable, avec une migration vers la 1.0 une fois celle-ci publiée en version stable.
2. **Prisma 7** : très répandu et stable, mais il ajoute une étape de génération de code et éloigne du SQL.
3. **Drizzle 1.0 RC** : la version visée à terme, mais son API change encore à chaque nouvelle RC.

## Décision

Option 1 : **Drizzle ORM 0.45**, avec **drizzle-kit** pour les migrations et le driver **`pg`** (node-postgres), le plus répandu.

- Le schéma Drizzle est du TypeScript ordinaire : compatible avec l'exécution directe par Node.js et avec `erasableSyntaxOnly`, sans génération de code.
- Les requêtes Drizzle suivent la structure du SQL, et le SQL produit peut être affiché pour vérification.
- Les migrations sont générées en fichiers SQL (`drizzle-kit generate`), relues dans la pull request qui les introduit, versionnées, et appliquées par l'outil de migration. La commande `push`, qui modifie la base sans laisser d'historique, n'est jamais utilisée.

## Conséquences

- Le schéma Drizzle doit reproduire exactement le schéma SQL de référence du modèle de données, contraintes comprises. Une migration qui s'en écarte est refusée en relecture.
- Le passage à Drizzle 1.0 fera l'objet d'une pull request dédiée, une fois la version stable publiée. Dependabot ne proposant pas les versions RC, aucune règle de blocage n'est nécessaire d'ici là.
- Les tests d'intégration du serveur (étape 6) s'exécuteront sur une vraie base PostgreSQL, avec Testcontainers.
