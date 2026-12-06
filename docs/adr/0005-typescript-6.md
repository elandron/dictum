# ADR-0005 : TypeScript 6 en attendant la compatibilité de typescript-eslint avec TypeScript 7

- **Statut** : Accepté
- **Date** : 2026-12-05

## Contexte

TypeScript 7 est sorti en juillet 2026. C'est une réécriture native du compilateur, environ dix fois plus rapide. Mais TypeScript 7.0 ne fournit pas l'interface de programmation du compilateur dont dépend typescript-eslint pour ses règles fondées sur les types. En décembre 2026, typescript-eslint n'accepte que les versions de TypeScript inférieures à 6.1.0.

## Options envisagées

1. **TypeScript 7 sans typescript-eslint** : compilation rapide, mais perte des règles de lint fondées sur les types (ou passage à un autre linter, moins répandu).
2. **TypeScript 6 et TypeScript 7 côte à côte** : TypeScript 6 pour l'éditeur et ESLint, TypeScript 7 pour la vérification des types en CI. Plus rapide, mais deux compilateurs à maintenir et des résultats qui peuvent diverger.
3. **TypeScript 6.0 seul** : une seule version, compatible avec tout l'outillage.

## Décision

Option 3 : **TypeScript 6.0** (`typescript@~6.0`). À l'échelle de Dictum, le gain de vitesse de TypeScript 7 est négligeable, alors que la simplicité et la cohérence de l'outillage comptent.

## Conséquences

- Les mises à jour majeures de TypeScript doivent être bloquées dans Dependabot tant que la situation n'a pas évolué.
- Cette décision sera réexaminée dès que typescript-eslint prendra en charge TypeScript 7 : un nouvel ADR remplacera alors celui-ci.
