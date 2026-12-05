# ADR-0001 : Consigner les décisions dans des ADR

- **Statut** : Accepté
- **Date** : 2026-12-05

## Contexte

Dictum est un projet personnel destiné à être présenté. Chaque choix technique doit pouvoir être expliqué et justifié, y compris des mois après avoir été pris. Les raisons d'un choix se perdent vite si elles ne sont écrites nulle part, ou seulement dans des conversations.

## Options envisagées

1. **Aucune trace formelle** : rapide, mais les raisons des choix se perdent.
2. **Un document de conception unique** : centralisé, mais il devient long et difficile à maintenir, et ne garde pas l'historique des décisions remplacées.
3. **Des ADR versionnés dans le dépôt** : un fichier court par décision, relu dans la même pull request que le code concerné.

## Décision

Option 3. Chaque décision structurante (outil, architecture, compromis) fait l'objet d'un ADR dans `docs/adr`, selon le modèle `0000-modele.md`.

## Conséquences

- Les décisions sont relues et versionnées avec le code qu'elles concernent.
- Un ADR accepté n'est pas modifié : une décision qui change donne lieu à un nouvel ADR qui remplace l'ancien.
- Les ADR serviront de base au récit de conception du projet.
