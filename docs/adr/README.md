# Décisions d'architecture (ADR)

Chaque décision structurante du projet est consignée dans un ADR (_Architecture Decision Record_) : un court document qui pose le contexte, les options envisagées, la décision et ses conséquences. Un ADR accepté n'est jamais réécrit : si la décision change, un nouvel ADR le remplace ou le précise.

Pour en créer un, copier [`0000-modele.md`](0000-modele.md) en le numérotant à la suite.

| N°                                                   | Décision                                                                          | Statut                                     |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------ |
| [0001](0001-consigner-les-decisions-dans-des-adr.md) | Consigner les décisions dans des ADR                                              | Accepté                                    |
| [0002](0002-monorepo-pnpm-typescript-node.md)        | Monorepo pnpm, TypeScript et Node.js 26                                           | Accepté, structure précisée par l'ADR-0009 |
| [0003](0003-licence-agpl.md)                         | Licence GNU AGPL-3.0                                                              | Accepté                                    |
| [0004](0004-outillage-qualite-et-ci.md)              | Outillage qualité et intégration continue                                         | Accepté, tests précisés par l'ADR-0014     |
| [0005](0005-typescript-6.md)                         | TypeScript 6 en attendant la compatibilité de typescript-eslint avec TypeScript 7 | Accepté                                    |
| [0006](0006-flux-de-travail-git.md)                  | Flux de travail Git                                                               | Accepté                                    |
| [0007](0007-client-dans-un-conteneur-distinct.md)    | Servir le client web dans un conteneur distinct du serveur de jeu                 | Accepté                                    |
| [0008](0008-jetons-de-session-dictum.md)             | Authentifier les connexions par un jeton de session émis par Dictum               | Accepté, format précisé par l'ADR-0010     |
| [0009](0009-decoupage-du-monorepo.md)                | Découpage du monorepo et sens des dépendances                                     | Accepté                                    |
| [0010](0010-verification-instance-et-sessions.md)    | Vérifier l'instance Discord et stocker les sessions en base                       | Accepté                                    |
| [0011](0011-principes-du-protocole.md)               | Principes du protocole temps réel                                                 | Accepté                                    |
| [0012](0012-drizzle-orm.md)                          | Accéder à PostgreSQL avec Drizzle ORM 0.45                                        | Accepté                                    |
| [0013](0013-postgresql-19-et-docker-compose.md)      | PostgreSQL 19, exécuté avec Docker Compose en développement                       | Accepté                                    |
| [0014](0014-strategie-de-test.md)                    | Stratégie de test                                                                 | Accepté                                    |
| [0015](0015-temporal-pour-les-dates.md)              | Utiliser l'API Temporal pour les dates et les fuseaux horaires                    | Accepté                                    |
