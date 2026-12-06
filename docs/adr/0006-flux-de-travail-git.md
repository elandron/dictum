# ADR-0006 : Flux de travail Git

- **Statut** : Accepté
- **Date** : 2026-12-06

## Contexte

Dictum est développé par une seule personne, mais doit montrer une méthode de travail professionnelle et rester lisible pour un relecteur extérieur. L'historique de `main` doit permettre de comprendre l'évolution du projet et de générer un changelog.

## Options envisagées

**Organisation des branches**

1. **Commits directs sur `main`** : rapide, mais sans relecture ni CI bloquante.
2. **GitFlow** (branches `develop`, `release`, `hotfix`) : adapté aux versions planifiées, trop lourd pour un service déployé en continu.
3. **GitHub Flow** : `main` toujours stable, une branche courte par tâche, fusion par pull request.

**Mode de fusion**

1. **Commit de fusion** : conserve tous les commits intermédiaires, historique non linéaire.
2. **Rebase** : historique linéaire, mais chaque commit intermédiaire arrive sur `main`.
3. **Squash** : un seul commit par pull request, historique linéaire.

## Décision

**GitHub Flow avec fusion par squash** :

- chaque tâche part d'une issue, rattachée à un jalon (un par bloc de la feuille de route) et suivie dans un tableau GitHub Projects ;
- une branche par issue, nommée `<type>/<n° d'issue>-<description>` ;
- une pull request obligatoire pour modifier `main`, avec CI verte et commits signés ;
- fusion par squash uniquement : le titre de la pull request, au format Conventional Commits, devient le message du commit sur `main` ;
- les branches sont supprimées automatiquement après fusion.

Ces règles sont imposées par les règles de protection de `main` et les réglages du dépôt.

## Conséquences

- `main` contient un commit par pull request, au format Conventional Commits : le changelog pourra en être généré automatiquement.
- Sur une branche, les commits peuvent rester fins et nombreux : seul le titre de la PR compte pour `main`.
- Chaque commit de `main` renvoie à sa pull request, qui renvoie à son issue : toute modification est traçable jusqu'à son objectif.
