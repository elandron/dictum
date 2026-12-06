# Dictum — Feuille de route phase 1

Dec 5, 2026 · @landron

## Objet et statut du document

La phase 1 mène Dictum de zéro à une Activité Discord en production, vérifiée par Discord et visible dans l'App Directory. Ce document trace les étapes à suivre et les outils envisagés pour y arriver. Les règles du jeu sont définies séparément dans « Dictum — Règles du jeu ».

C'est un document vivant. Cette première version est une ligne directrice : une liste d'étapes et d'outils, sans détail d'implémentation. Chaque étape sera précisée au moment de l'aborder, et les étapes de bilan servent à réviser la suite. À la fin du projet, il deviendra le récit chronologique de la conception, avec chaque décision justifiée.

Les choix d'outils sont des propositions initiales. Chacun sera confirmé, ou remplacé, par un enregistrement de décision d'architecture (ADR, voir « Principes de travail ») au moment où il entre en jeu.

## Principes de travail

Ces pratiques s'appliquent à toutes les étapes, dès le premier commit. Elles ne sont pas une étape à part.

- **Chaque décision est tracée.** Tout choix structurant (outil, architecture, compromis) fait l'objet d'un ADR (_Architecture Decision Record_) : un court fichier dans le dépôt qui pose le contexte, les options envisagées, la décision et ses conséquences. C'est la matière première pour justifier le projet devant un recruteur.
- **Le travail est planifié et suivi.** Chaque tâche est une issue, regroupée par jalon et suivie sur un tableau de projet.
- **Aucun changement direct sur la branche principale.** Tout passe par une branche et une pull request relue (y compris par soi-même avec une checklist), et la CI doit être verte avant la fusion.
- **L'historique est lisible.** Messages de commit au format Conventional Commits, versions numérotées selon le versionnage sémantique, changelog tenu à jour.
- **Le code est vérifié automatiquement.** Typage strict, linter et formatage appliqués avant chaque commit et dans la CI.
- **La logique critique est testée.** Les règles du jeu (coloration, normalisation, changement de jour) sont écrites en développement piloté par les tests, et la couverture est suivie.
- **La sécurité est intégrée dès le départ.** Aucun secret dans le code, dépendances et images analysées automatiquement, principe du moindre privilège partout.
- **Tout est reproductible.** L'infrastructure est décrite en code, et l'environnement de développement se monte en une commande.
- **Les décisions s'appuient sur des mesures.** Capacité, latence et coût sont mesurés plutôt que supposés.
- **La documentation avance avec le code.** README, schémas d'architecture et procédures d'exploitation sont mis à jour dans la même pull request que le code qu'ils décrivent.

## Anticiper la phase 2

En phase 2, Dictum rejoindra une plateforme multi-nœud (Kubernetes) qui hébergera plusieurs applications. La phase 1 reste volontairement simple (un seul serveur), mais l'application est conçue dès maintenant pour migrer sans réécriture. Ces règles ne coûtent presque rien en phase 1 et évitent un gros chantier ensuite :

- **Conteneurs dès le départ.** L'application tourne dans des images Docker publiées dans un registre, en développement comme en production.
- **Configuration par variables d'environnement.** Rien n'est codé en dur, et les secrets sont injectés au démarrage.
- **État durable hors du processus.** Les grilles, sessions et classements vivent dans PostgreSQL, jamais sur le disque ou dans la mémoire du serveur. Un serveur peut être arrêté à tout moment sans perte.
- **État éphémère isolé derrière une interface.** La saisie en cours et la diffusion aux joueurs passent par un module unique. En phase 1, il fonctionne en mémoire ; en phase 2, il pourra s'appuyer sur un bus de messages (Redis) partagé entre plusieurs instances, sans toucher au reste du code.
- **Sondes de santé.** Des points d'accès de vivacité et de disponibilité (`/healthz`, `/readyz`), exactement ce qu'attend Kubernetes.
- **Arrêt propre.** Sur signal d'arrêt (SIGTERM), le serveur prévient les joueurs, ferme les connexions proprement et laisse les clients se reconnecter ailleurs.
- **Observabilité standard.** Logs structurés en JSON et métriques au format Prometheus, que la plateforme collectera telles quelles.
- **Outils communs aux deux phases.** Reverse proxy, gestion des secrets et outils d'infrastructure sont choisis pour être réutilisés en phase 2 (voir « Outils retenus »).

## Bloc A — Fondations

### Étape 0 — Cadrage (terminée)

- Règles et modalités du jeu fixées, nom choisi.
- Livrable : « Dictum — Règles du jeu ».

### Étape 1 — Dépôt et méthode de travail (en cours)

Mettre en place le cadre de travail avant la première ligne de code. Le socle technique est en place depuis le 5 décembre 2026 ; il reste la configuration de GitHub.

- [x] Dépôt **GitHub** public sous licence **AGPL-3.0** (ADR-0003), commits signés et vérifiés.
- [x] Monorepo **pnpm workspaces** (`apps/client`, `apps/server`, `packages/shared`), **Node.js 26** et pnpm figés dans le dépôt (ADR-0002).
- [x] **TypeScript 6.0** en mode strict renforcé, **ESLint** (typescript-eslint, règles fondées sur les types), **Prettier**, **Vitest** (ADR-0004). TypeScript 7 écarté tant que typescript-eslint ne le prend pas en charge (ADR-0005).
- [x] Contrôles avant commit avec **Lefthook**, messages vérifiés par **commitlint** (Conventional Commits).
- [x] Intégration continue **GitHub Actions** (formatage, lint, types, tests), obligatoire pour fusionner.
- [x] Branche `main` protégée : pull request obligatoire, commits signés, historique linéaire, fusion par squash uniquement.
- [x] README et ADR 0001 à 0005 dans `docs/adr`.
- [ ] Modèles d'issues et de pull requests (avec checklist de relecture), labels.
- [ ] Tableau **GitHub Projects** avec un jalon par bloc.
- [ ] **Dependabot** pour npm et GitHub Actions, mises à jour majeures de TypeScript bloquées (ADR-0005).
- [ ] Sécurité du dépôt : détection des secrets et blocage à la poussée, signalement privé des vulnérabilités, fichier `SECURITY.md`.

### Étape 2 — Architecture et conception

Concevoir avant de coder, et le documenter.

- Schéma d'architecture (modèle **C4**, dessiné en **Mermaid** dans le dépôt).
- Protocole client–serveur : liste des messages WebSocket, décrits par des schémas **Zod** partagés entre client et serveur, qui servent à la fois de types et de validation.
- Modèle de données (joueurs, grilles, essais, appartenance aux salons, mots du jour).
- Règles de filtrage côté serveur : ce que chaque joueur a le droit de recevoir (voir le tableau de visibilité des règles du jeu).
- Environnement local reproductible avec **Docker Compose** (PostgreSQL).
- ADR pour chaque choix structurant de cette étape.

### Étape 3 — Dictionnaire

Construire les listes de mots, données centrales du jeu.

- Choisir une source de dictionnaire français libre, en vérifiant sa licence.
- Script de construction reproductible : normalisation (accents, Ç, Œ, Æ), exclusion des mots composés, filtre 5–10 lettres, liste des mots acceptés et liste des mots à deviner.
- Liste noire des mots injurieux ou sensibles, versionnée dans le dépôt.
- Méthode de tirage du mot du jour : sans répétition, imprévisible pour les joueurs, mais reproductible pour le serveur.

### Étape 4 — Logique de jeu

Coder les règles comme un module autonome, sans réseau ni base de données.

- Algorithme de coloration, lettres en double comprises, normalisation des saisies, validation des essais, états d'une partie.
- Calcul du jour de jeu (minuit, Europe/Paris), passages à l'heure d'été et d'hiver compris.
- Développé en TDD avec **Vitest**, avec un objectif de couverture élevé sur ce module : c'est le cœur métier du jeu.

## Bloc B — Développement de l'Activité

### Étape 5 — Squelette de l'Activité

Faire tourner une première version minimale dans Discord, de bout en bout.

- Application Discord de **développement**, distincte de celle de production qui sera créée au bloc D.
- Client **React** construit avec **Vite**, connecté à Discord par l'**Embedded App SDK**.
- Authentification OAuth2 : le serveur échange le code contre un jeton, sans jamais exposer le secret au client.
- Accès depuis Discord en local grâce à un tunnel **cloudflared**, et configuration des URL Mappings.
- Critère de fin : deux comptes lancent l'Activité dans un même salon vocal et se voient mutuellement.

### Étape 6 — Serveur de jeu et persistance

Implémenter les règles côté serveur, qui fait autorité.

- Serveur **Node.js** avec **Fastify** et WebSocket (**@fastify/websocket**, basé sur **ws**).
- Base **PostgreSQL**, schéma et migrations versionnées avec **Drizzle ORM**.
- Authentification de chaque connexion WebSocket à partir de l'identité Discord.
- Le mot du jour ne quitte jamais le serveur : validation et coloration sont faites côté serveur.
- Sauvegarde de chaque essai, reprise de la grille à la reconnexion.
- Sessions et changement de jour : délai de grâce de 20 secondes, maintien du mot après minuit, reconnexion forcée au deuxième minuit.
- Limitation du débit des messages par joueur, plafond de 20 joueurs par salon.
- Tests d'intégration sur une vraie base PostgreSQL lancée par **Testcontainers**.

### Étape 7 — Temps réel multijoueur

Partager la progression entre les joueurs d'un salon.

- Présence des joueurs par salon et par mot du jour.
- Diffusion regroupée : un résumé envoyé à intervalle fixe (de l'ordre de 150 à 250 ms) plutôt qu'un message par touche.
- Filtrage par destinataire : couleurs seules, ou lettres pour les joueurs qui ont fini, selon les règles de visibilité.
- Mode spectateur et bascule automatique quand le joueur observé se déconnecte.
- Diffusion isolée derrière une interface, en mémoire pour l'instant (voir « Anticiper la phase 2 »).

### Étape 8 — Interface

Concevoir et réaliser l'interface, qui fera l'objet de son propre document.

- Maquettes, pensées d'abord pour le téléphone, y compris les grilles de 10 lettres.
- Clavier intégré sans accents, affichage des grilles des autres joueurs, accès au mode spectateur.
- Accessibilité : contrastes suffisants et un mode qui ne repose pas uniquement sur les couleurs (pour les joueurs daltoniens).
- Tests de bout en bout des parcours principaux avec **Playwright**.

### Étape 9 — Classement

Fonctionnalité secondaire, développée une fois le cœur du jeu stable.

- Classement par salon et par jour, ordre et temps conformes aux règles, 10 premiers plus sa propre position.
- Affichage du mot réponse pour les joueurs ayant terminé.

### Étape 10 — Bilan intermédiaire

Faire le point quand le jeu est complet en environnement de développement.

- Revue de l'avancement, des ADR et de la dette technique.
- Partie de test avec des amis et recueil des retours.
- Révision de ce document et des priorités du bloc C.

## Bloc C — Mise en production

### Étape 11 — Industrialisation

Rendre l'application livrable et exploitable. L'intégration continue de base (typage, lint, tests) existe depuis l'étape 1 ; cette étape la complète.

- Images **Docker** multi-étapes, légères, exécutées sans privilèges root.
- Publication des images dans **GitHub Container Registry**, analyse des vulnérabilités avec **Trivy**.
- Versions publiées sur tag Git, avec versionnage sémantique et changelog générés automatiquement.
- Observabilité : logs structurés avec **Pino**, métriques Prometheus exposées par **prom-client**, sondes `/healthz` et `/readyz`.
- Arrêt propre sur SIGTERM et reconnexion automatique des clients.

### Étape 12 — Infrastructure de production

Déployer sur un serveur décrit entièrement en code.

- Un **VPS** chez un hébergeur européen, dimensionné au plus juste.
- Création du serveur, du pare-feu et des enregistrements DNS avec **OpenTofu** (compatible Terraform).
- Configuration et durcissement du serveur avec **Ansible** : accès SSH par clé uniquement, pare-feu, mises à jour de sécurité automatiques, installation de Docker.
- Exécution avec **Docker Compose**, derrière le reverse proxy **Traefik** qui gère les certificats TLS (Let's Encrypt).
- Secrets chiffrés dans le dépôt avec **SOPS** et **age**.
- Déploiement continu par **GitHub Actions** : à chaque version publiée, migration de la base puis redémarrage maîtrisé.
- Sauvegardes automatiques de PostgreSQL vers un stockage objet compatible S3, avec une restauration réellement testée.
- Surveillance : alerte si le service est indisponible, et suivi des métriques principales.

### Étape 13 — Tests de charge et de résilience

Mesurer les limites réelles au lieu de les supposer.

- Scénarios de charge WebSocket avec **k6** : nombre de salons, joueurs qui tapent en continu, latence ressentie.
- Identification du premier goulot d'étranglement et de la capacité d'une instance.
- Tests de résilience : arrêt brutal du serveur en pleine partie, déploiement en pleine partie, redémarrage de la base.
- Résultats documentés dans le dépôt, avec les chiffres.

## Bloc D — Publication et bilan

### Étape 14 — Conformité

Remplir les obligations légales et celles de Discord avant d'ouvrir le jeu au public.

- Inventaire des données personnelles conservées (identifiants Discord, grilles, appartenance aux salons), durée de conservation, conformité au **RGPD**.
- Rédaction d'une politique de confidentialité et de conditions d'utilisation, exigées pour la vérification par Discord.
- Procédure de suppression des données sur demande d'un joueur.
- Vérification du respect des conditions et de la politique développeur de Discord.

### Étape 15 — Lancement et vérification Discord

Passer du prototype à une application publique.

- Création de l'application Discord de **production**, configurée sur l'infrastructure de production.
- Phase de test ouverte à un cercle restreint (amis, associations), correction des retours.
- Demande de vérification de l'application auprès de Discord.
- Fiche de l'App Directory (description, visuels, catégories), puis activation de la Discovery.
- Critère de fin : Dictum est vérifiée et trouvable dans l'App Directory.

### Étape 16 — Bilan de fin de phase 1

Clore la phase et préparer la suite.

- Rétrospective : ce qui a marché, ce qui a coûté plus cher que prévu, ce qu'il faudrait refaire autrement.
- Mise à jour finale de ce document en récit chronologique, avec les liens vers les ADR.
- Chiffres clés pour le CV et les entretiens (capacité mesurée, disponibilité, nombre de salons et de joueurs).
- Liste des adaptations nécessaires pour la phase 2.

## Outils retenus

Les choix suivent trois critères : l'outil est adapté au besoin, il est répandu dans l'industrie, et il resservira en phase 2 ou en entreprise. Chaque ligne sera confirmée par un ADR au moment de son adoption.

| Outil                              | Usage                                           | Pourquoi ce choix                                                                                                                                | Alternative écartée                                                                           |
| ---------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| TypeScript                         | Langage du client et du serveur                 | Un seul langage et des types partagés : le protocole client–serveur est vérifié à la compilation. L'Embedded App SDK est lui-même en TypeScript. | Go côté serveur : performant, mais deux langages et pas de types partagés.                    |
| pnpm workspaces                    | Monorepo client / serveur / partagé             | Rapide, strict sur les dépendances, gestion native des sous-projets.                                                                             | Plusieurs dépôts : synchronisation des versions pénible.                                      |
| React + Vite                       | Client de l'Activité                            | Bibliothèque d'interface la plus répandue, Vite est le standard actuel pour le build.                                                            | Svelte : léger, mais moins demandé sur le marché.                                             |
| Fastify + ws                       | Serveur HTTP et WebSocket                       | Performant, validation et logs intégrés ; WebSocket « brut » pour maîtriser et mesurer le protocole.                                             | Socket.IO ou Colyseus : pratiques, mais masquent le protocole qu'on veut justement concevoir. |
| Zod                                | Schémas des messages                            | Un même schéma donne le type et la validation à l'exécution.                                                                                     | Validation manuelle : source d'erreurs.                                                       |
| PostgreSQL                         | Données durables                                | Standard du marché, accessible en réseau, donc prêt pour plusieurs instances en phase 2.                                                         | SQLite : parfait sur un serveur, bloquant dès qu'on en a plusieurs.                           |
| Drizzle ORM                        | Requêtes et migrations                          | Proche du SQL, typé, migrations versionnées.                                                                                                     | Prisma : très répandu, mais plus lourd et plus éloigné du SQL (à arbitrer).                   |
| Vitest, Testcontainers, Playwright | Tests unitaires, d'intégration, de bout en bout | Standards actuels de l'écosystème ; Testcontainers teste contre une vraie base.                                                                  | Jest : plus lent avec TypeScript et Vite.                                                     |
| GitHub + GitHub Actions            | Code, suivi, CI/CD, registre d'images           | Visible par les recruteurs, tout est intégré au même endroit.                                                                                    | GitLab : excellent, mais moins visible pour un portfolio.                                     |
| Docker + Docker Compose            | Exécution en développement et en production     | Standard de fait ; les images seront reprises telles quelles par Kubernetes en phase 2.                                                          | Exécution directe sur le serveur : non reproductible.                                         |
| Traefik                            | Reverse proxy et TLS                            | Configuration automatique à partir des conteneurs Docker ; c'est aussi le contrôleur d'entrée par défaut de K3s en phase 2.                      | Caddy : plus simple, mais sans continuité avec la phase 2.                                    |
| OpenTofu                           | Création de l'infrastructure                    | Infrastructure as code au standard Terraform, sous licence libre.                                                                                | Terraform : même langage, licence plus restrictive (à arbitrer).                              |
| Ansible                            | Configuration des serveurs                      | Standard répandu, sans agent, réutilisable pour préparer les nœuds de la phase 2.                                                                | Scripts shell : non idempotents, difficiles à maintenir.                                      |
| SOPS + age                         | Secrets chiffrés dans Git                       | Simple, sans serveur à gérer, et compatible avec le GitOps de la phase 2.                                                                        | Vault : surdimensionné pour un seul serveur.                                                  |
| Pino + prom-client                 | Logs et métriques                               | Formats standards (JSON, Prometheus) collectés tels quels en phase 2.                                                                            | Logs en texte libre : inexploitables à grande échelle.                                        |
| Trivy                              | Analyse de sécurité des images                  | Libre, rapide, très répandu en CI.                                                                                                               | Aucune analyse : risque non maîtrisé.                                                         |
| k6                                 | Tests de charge                                 | Scénarios scriptables, gestion native des WebSockets, résultats chiffrés.                                                                        | Artillery : proche, moins répandu.                                                            |
| cloudflared                        | Tunnel de développement                         | Gratuit, utilisé par le guide officiel de Discord pour développer une Activité.                                                                  | ngrok : limites de la version gratuite.                                                       |

## Points à arbitrer

Ces questions seront tranchées par un ADR à l'étape indiquée.

| Question                         | Options                                                                                                    | Étape            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------- |
| Source du dictionnaire           | Listes françaises libres, à comparer selon leur licence et leur couverture des formes conjuguées           | 3                |
| Outil d'accès à la base          | Drizzle ORM ou Prisma                                                                                      | 2                |
| Environnement intermédiaire      | Un environnement de préproduction en plus du développement et de la production, ou non                     | 10               |
| Outil d'infrastructure as code   | OpenTofu ou Terraform                                                                                      | 12               |
| Hébergeur du VPS                 | Fournisseurs européens à comparer sur le prix, l'API et la région                                          | 12               |
| Surveillance                     | Prometheus et Grafana auto-hébergés, offre gratuite d'un service hébergé, ou simple sonde de disponibilité | 12               |
| Suivi des erreurs applicatives   | Service dédié (type Sentry) ou logs seuls                                                                  | 11               |
| Nom de domaine et budget mensuel | À définir                                                                                                  | 12               |
| Disponibilité du nom « Dictum »  | Vérification INPI et EUIPO, classes 9, 28 et 41                                                            | Avant l'étape 15 |

## Historique des versions

| Version | Date            | Changements                                                                                                     |
| ------- | --------------- | --------------------------------------------------------------------------------------------------------------- |
| 0.2     | 5 décembre 2026 | Avancement de l'étape 1 : socle technique, CI et protection de `main` en place. TypeScript 6 retenu (ADR-0005). |
| 0.1     | 5 décembre 2026 | Première version : ligne directrice en 17 étapes et choix d'outils initiaux.                                    |
