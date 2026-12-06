# ADR-0003 : Licence GNU AGPL-3.0

- **Statut** : Accepté
- **Date** : 2026-12-05

## Contexte

Le dépôt est public pour servir de vitrine. Il faut choisir les conditions de réutilisation du code. Dictum est un service accessible en ligne : sous une licence libre classique, quelqu'un pourrait le reprendre, le modifier et l'héberger sans jamais publier ses modifications.

## Options envisagées

1. **MIT** : très permissive, toute réutilisation est possible, y compris dans un produit fermé.
2. **GPL-3.0** : le code dérivé doit rester libre, mais l'obligation ne s'applique qu'en cas de distribution du logiciel, pas lorsqu'il est seulement hébergé.
3. **AGPL-3.0** : comme la GPL, mais l'obligation s'applique aussi aux services accessibles en réseau.
4. **Aucune licence** : code visible mais non réutilisable, ce qui va à l'encontre d'un projet ouvert.

## Décision

Option 3, **GNU AGPL-3.0 seule** (identifiant SPDX `AGPL-3.0-only`). C'est la seule option qui garantit que toute version modifiée de Dictum proposée en ligne reste ouverte.

## Conséquences

- Le texte de la licence est dans `LICENSE`, et chaque `package.json` déclare `AGPL-3.0-only`.
- La section 13 de la licence demande d'offrir le code source aux utilisateurs du service : l'Activité devra afficher un lien vers ce dépôt.
- Toute dépendance ajoutée devra avoir une licence compatible avec l'AGPL (MIT, BSD, Apache-2.0, LGPL…), à vérifier lors de son ajout.
