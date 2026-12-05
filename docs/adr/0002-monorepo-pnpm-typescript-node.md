# ADR-0002 : Monorepo pnpm, TypeScript et Node.js 26

- **Statut** : Accepté
- **Date** : 2026-12-05

## Contexte

Dictum se compose d'un client (l'Activité Discord, une application web) et d'un serveur de jeu. Les deux échangent des messages en temps réel : leur format doit rester identique des deux côtés, sans quoi les erreurs n'apparaissent qu'à l'exécution. L'Embedded App SDK de Discord est écrit en TypeScript.

## Options envisagées

1. **Deux dépôts séparés** : indépendants, mais les versions du protocole sont difficiles à synchroniser.
2. **Un monorepo avec un seul langage, TypeScript** : client, serveur et code partagé dans le même dépôt, types communs vérifiés à la compilation.
3. **Un monorepo avec un serveur en Go** : serveur performant, mais deux langages et aucun type partagé.

Pour l'outil de gestion du monorepo : npm workspaces, Yarn ou pnpm.

## Décision

Option 2, avec :

- **TypeScript** pour le client et le serveur ;
- **pnpm workspaces** : rapide, économe en espace disque, et strict sur les dépendances (un sous-projet ne peut pas utiliser une dépendance qu'il n'a pas déclarée) ;
- **Node.js 26**, version LTS actuelle, figée dans `.nvmrc` et dans le champ `engines` ;
- la version de pnpm figée dans le champ `packageManager` et appliquée par Corepack, pour que le poste de développement et la CI utilisent exactement la même.

Structure : `apps/client`, `apps/server`, `packages/shared`.

## Conséquences

- Un changement de protocole est fait en une seule pull request, et vérifié des deux côtés par le compilateur.
- Depuis Node.js 25, Corepack n'est plus fourni avec Node : il doit être installé explicitement, sur les postes comme en CI et dans les images Docker.
- Le développement se fait sous Linux (ou WSL2, avec le dépôt dans le système de fichiers Linux), comme la CI et la production.
