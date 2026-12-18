# ADR-0015 : Utiliser l'API Temporal pour les dates et les fuseaux horaires

- **Statut** : Accepté
- **Date** : 2026-12-18

## Contexte

Le jour de jeu change à minuit, heure de Paris, y compris lors des passages à l'heure d'été et à l'heure d'hiver. Ce calcul appartient à `packages/game`, qui ne doit dépendre d'aucune bibliothèque ([ADR-0009](0009-decoupage-du-monorepo.md)). L'objet `Date` historique de JavaScript ne connaît que l'UTC et le fuseau de la machine : il se prête mal au calcul d'une date dans un fuseau donné.

Node.js 26 active par défaut l'API standard Temporal, et TypeScript 6.0 en fournit les types (`lib.esnext.temporal.d.ts`).

## Options envisagées

1. **`Date` et `Intl.DateTimeFormat`** : disponibles partout, mais le calcul d'un jour dans un fuseau passe par du formatage de chaînes, fragile autour des changements d'heure.
2. **Une bibliothèque de dates** (date-fns-tz, Luxon) : éprouvée, mais `packages/game` devrait en dépendre.
3. **L'API Temporal** : standard, intégrée à Node.js 26, avec des types précis pour un instant (`Temporal.Instant`), une date sans heure (`Temporal.PlainDate`) et une date dans un fuseau (`Temporal.ZonedDateTime`).

## Décision

Option 3 : **Temporal**, sans polyfill. Les packages qui l'utilisent ajoutent `ESNext.Temporal` à leurs bibliothèques de types. Un jour de jeu est représenté par un `Temporal.PlainDate`, et l'heure courante est toujours fournie en paramètre aux fonctions de `packages/game`, jamais lue à l'intérieur : les fonctions restent pures et testables à n'importe quel instant, changements d'heure compris.

## Conséquences

- `packages/game` reste sans dépendance.
- Le code qui utilise Temporal exige Node.js 26, ce qui est déjà la version imposée au projet (ADR-0002).
- Côté client, Temporal n'est pas encore disponible dans tous les navigateurs utilisés par Discord. Le client ne calcule pas le jour de jeu, qui lui est fourni par le serveur. S'il devait un jour manipuler des dates Temporal, un polyfill serait ajouté au client uniquement.
- Le fuseau `Europe/Paris` est une constante du package, conformément aux règles du jeu.
