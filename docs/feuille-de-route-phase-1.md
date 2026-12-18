# Dictum — Feuille de route phase 1

Dernière mise à jour : 18 décembre 2026 (version 0.4)

## Objet et statut du document

La phase 1 mène Dictum de zéro à une Activité Discord en production, vérifiée par Discord et visible dans l'App Directory. Ce document trace les étapes à suivre et les outils envisagés pour y arriver. Les règles du jeu sont définies séparément dans [Règles du jeu](regles-du-jeu.md).

C'est un document vivant. Il sert de ligne directrice : une liste d'étapes et d'outils, sans détail d'implémentation. Chaque étape est précisée au moment de l'aborder, et les bilans servent à réviser la suite. À la fin du projet, il deviendra le récit chronologique de la conception, avec chaque décision justifiée.

Les choix d'outils sont des propositions initiales. Chacun est confirmé, ou remplacé, par un enregistrement de décision d'architecture (ADR, voir « Principes de travail ») au moment où il entre en jeu.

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
- **Les hypothèses risquées sont vérifiées tôt.** Ce dont dépend l'architecture est testé par un prototype jetable avant d'être pris pour acquis.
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

## Calendrier prévisionnel

La phase 1 est prévue sur **un peu moins de six mois, de décembre 2026 à fin mai 2027**. L'objectif initial de trois mois est trop juste : il ne couvrirait que le développement du jeu (jusqu'à l'étape 7 environ), sans la mise en production ni la publication.

Le calendrier tient compte du projet mené en parallèle des cours, à un rythme plus lent que celui du lancement. Il suppose des vacances de fin d'année du 19 décembre au 4 janvier, pendant lesquelles le projet avance normalement, puis une période d'examens en janvier, pendant laquelle il ralentit. Ces hypothèses sont à ajuster au calendrier réel. Le délai de vérification par Discord (étape 15) ne dépend pas du projet et peut décaler la fin de la phase.

| Bloc                            | Étapes  | Période                           | Fin visée       |
| ------------------------------- | ------- | --------------------------------- | --------------- |
| A — Fondations                  | 0 à 4   | 4 décembre 2026 – 17 janvier 2027 | 17 janvier 2027 |
| B — Développement de l'Activité | 5 à 10  | 18 janvier – 28 mars 2027         | 28 mars 2027    |
| C — Mise en production          | 11 à 13 | 29 mars – 25 avril 2027           | 25 avril 2027   |
| D — Publication et bilan        | 14 à 16 | 26 avril – 23 mai 2027            | 23 mai 2027     |

Si le temps manque, le classement (étape 9), fonctionnalité secondaire selon les règles du jeu, peut être reporté après la publication sans compromettre l'expérience de jeu. Les dates de fin de bloc sont reportées sur les jalons GitHub.

**Avancement au 18 décembre 2026** : étapes 0 à 2 terminées, avec deux jours d'avance sur l'étape 2. Le calendrier est maintenu.

## Bloc A — Fondations

### Étape 0 — Cadrage · 4 décembre 2026 (terminée)

- Règles et modalités du jeu fixées, nom choisi.
- Livrable : [Règles du jeu](regles-du-jeu.md).

### Étape 1 — Dépôt et méthode de travail · 5–6 décembre 2026 (terminée)

Mettre en place le cadre de travail avant la première ligne de code.

- [x] Dépôt **GitHub** public sous licence **AGPL-3.0** (ADR-0003), commits signés et vérifiés.
- [x] Monorepo **pnpm workspaces** (`apps/client`, `apps/server`, `packages/shared`, renommé `packages/protocol` à l'étape 2), **Node.js 26** et pnpm figés dans le dépôt (ADR-0002).
- [x] **TypeScript 6.0** en mode strict renforcé, **ESLint** (typescript-eslint, règles fondées sur les types), **Prettier**, **Vitest** (ADR-0004). TypeScript 7 écarté tant que typescript-eslint ne le prend pas en charge (ADR-0005).
- [x] Contrôles avant commit avec **Lefthook**, messages vérifiés par **commitlint** (Conventional Commits).
- [x] Intégration continue **GitHub Actions** (formatage, lint, types, tests), obligatoire pour fusionner.
- [x] Branche `main` protégée : pull request obligatoire, commits signés, historique linéaire, fusion par squash uniquement (ADR-0006).
- [x] Modèles d'issues (tâche, bug) et de pull requests avec checklist de relecture, labels par type.
- [x] Tableau **GitHub Projects** et un jalon par bloc.
- [x] **Dependabot** pour npm et GitHub Actions, mises à jour majeures de TypeScript bloquées (ADR-0005).
- [x] Sécurité du dépôt : détection des secrets et blocage à la poussée, analyse CodeQL, signalement privé des vulnérabilités, `SECURITY.md`.
- [x] Documentation : README, `CONTRIBUTING.md`, règles du jeu et feuille de route dans `docs/`, ADR 0001 à 0006.

### Bilan de l'étape 1

**Ce qui a bien marché**

- Les décisions ont été prises avant le code, et tracées : six ADR, dont un vrai compromis (TypeScript 6 plutôt que 7) qui n'aurait pas été vu sans vérifier l'état actuel des outils.
- Le cadre est contraignant pour de vrai : impossible de modifier `main` sans pull request, sans CI verte ni commit signé. Les règles ne reposent pas sur la discipline.
- La documentation vit dans le dépôt : un nouvel arrivant y trouve tout, sans contexte extérieur.

**Ce qui a coûté plus cher que prévu**

- L'environnement de travail : dépôt d'abord placé sur le disque Windows (`/mnt/c`) puis déplacé dans le système de fichiers Linux de WSL, livraison des fichiers par un dossier intermédiaire, et protection du dossier `.github`, qui impose de passer par une archive.
- Des approximations, corrigées en cours de route : Corepack présenté à tort comme fourni avec Node (il ne l'est plus depuis Node 25), des versions d'actions GitHub données sans confirmation, et une première méthode de livraison qui risquait d'écraser `package.json`.

**Ce qu'on en retient**

- Vérifier systématiquement l'état actuel d'un outil avant de l'intégrer, plutôt que de se fier à ce qu'on croit savoir.
- Une livraison correspond à un sous-dossier dédié, jamais à une copie globale.
- Dependabot lit correctement le lockfile de pnpm 12. Ses pull requests sont fusionnées une par une : directement si la CI est verte pour une mise à jour mineure, après lecture des notes de version pour une mise à jour majeure.

**Changements décidés pour la suite**

- Les étapes « Logique de jeu » et « Dictionnaire » sont inversées : le script du dictionnaire réutilisera les fonctions de normalisation de la logique de jeu au lieu de les dupliquer. Cet ordre sera réexaminé à la fin de l'étape 2.
- Un prototype jetable est ajouté à l'étape 2, pour vérifier les hypothèses liées à Discord avant de concevoir l'architecture.
- La logique de jeu sera isolée dans son propre package, à décider à l'étape 2.
- Le circuit de livraison actuel est conservé. Relier Claude à GitHub reste une option pour plus tard.

**Questions ouvertes**

- Les types de TypeScript 6.0 couvrent-ils l'API Temporal, activée par défaut dans Node 26 et utile au calcul du jour de jeu ? À vérifier à l'étape 3.
- Drizzle ou Prisma pour l'accès à la base : à trancher à l'étape 2.

### Étape 2 — Architecture et conception · 7–18 décembre 2026 (terminée)

Concevoir avant de coder, et le documenter.

- [x] **Prototype jetable Discord** (branche `spike/10-prototype-discord`, non fusionnée) : WebSockets, latence, SDK, mobile et participants mesurés sur trois plateformes. Conclusions dans [Prototype Discord](prototype-discord.md).
- [x] **Architecture** selon le modèle C4 : contexte, conteneurs, composants du serveur, répartition de l'état et déploiement. Client web servi par un conteneur distinct (ADR-0007), jetons de session émis par Dictum (ADR-0008). Voir [Architecture](architecture.md).
- [x] **Découpage du monorepo** : `packages/game` (règles pures, sans aucune dépendance) et `packages/protocol`, packages consommés directement en TypeScript, avec `erasableSyntaxOnly` et un contrôle des dépendances en CI (ADR-0009).
- [x] **Protocole client–serveur** : authentification avec vérification de l'instance auprès de Discord, sessions stockées en base (ADR-0010), messages JSON validés par Zod, vue du salon complète et filtrée par destinataire, essais idempotents, version unique (ADR-0011). Voir [Protocole](protocole.md).
- [x] **Modèle de données** : six tables, règles critiques garanties par des contraintes, couleurs et classement non stockés, schéma de référence testé sur PostgreSQL 19. Drizzle ORM 0.45 (ADR-0012). Voir [Modèle de données](modele-de-donnees.md).
- [x] **Environnement local** : PostgreSQL 19 avec Docker Compose, quatre commandes `pnpm db:*`, configuration vérifiée en CI (ADR-0013).

### Bilan de l'étape 2

**Ce qui a bien marché**

- **Le prototype a changé la conception, comme prévu.** Trois constats mesurés en une session ont directement façonné le protocole : sur mobile, une coupure est silencieuse ; la liste des participants de Discord ne reflète pas la connexion ; l'adresse IP des joueurs est invisible. Sans prototype, ces points auraient été découverts au bloc B, avec du code à reprendre.
- **Décider avant de rédiger** : chaque sous-étape a commencé par des propositions argumentées, validées avant l'écriture des documents. Aucun document n'a eu à être réécrit.
- **Tout livrable a été vérifié avant livraison** : syntaxe des diagrammes, `pnpm check` sur une copie complète du dépôt, schéma SQL exécuté sur PostgreSQL puis sur PostgreSQL 19. Ces vérifications ont détecté deux défauts avant qu'ils n'atteignent le dépôt : un champ de log écrasé dans le serveur du prototype, et un ordre de classement contraire aux règles.
- **Une faille de sécurité trouvée à la conception** : le salon d'un joueur aurait pu être falsifié par le client. Il est désormais vérifié auprès de Discord (ADR-0010).
- **L'état actuel des outils a été vérifié avant chaque choix**, conformément au bilan de l'étape 1 : PostgreSQL 19, Drizzle 1.0 encore en release candidate, Prisma 7. Ces vérifications ont orienté trois ADR.
- **Le calendrier est tenu** : étape terminée le 18 décembre, pour une échéance au 20.

**Ce qui a coûté plus cher que prévu**

- **Le prototype a perdu une partie de ses données** : la plateforme de chaque connexion n'était pas transmise au serveur, et l'authentification n'avait lieu qu'au chargement de la page. Les notes des testeurs ont permis de compléter l'analyse.
- **Un scénario n'a pas pu être mené** : le lancement en message privé, qui reste un risque ouvert.
- **Le formatage des livraisons** : mis en forme hors du dépôt, les fichiers ne suivaient pas la configuration de Prettier. Les hooks Git l'ont corrigé au commit, sans conséquence.
- **Certains fichiers ne peuvent pas être livrés entiers** (`package.json`, qui contient les dépendances, et les fichiers de `.github`, protégés) : ils sont modifiés par des commandes ciblées ou des extraits à insérer.

**Ce qu'on en retient**

- Toute livraison est testée sur une copie complète du dépôt, avec sa propre configuration, avant d'être transmise.
- Un prototype doit être essayé à blanc avant la session de mesure, pour vérifier que chaque donnée attendue remonte bien.
- Un document de spécification qui contient du code (SQL, configuration) est exécuté, pas seulement relu.

**Changements décidés pour la suite**

- **L'ordre logique de jeu puis dictionnaire est confirmé** : le script du dictionnaire réutilisera la normalisation de `packages/game`.
- **L'étape 5 s'enrichit** de quatre points issus de l'étape 2 : jeton de bot Discord, nouvel essai du lancement en message privé, choix du nom affiché, tunnel de développement à adresse fixe.
- **Les étapes 6, 11, 12 et 14 intègrent les décisions de conception** : transaction d'enregistrement des essais, schéma Drizzle conforme au schéma de référence, exécution directe de TypeScript en production à vérifier, version exacte de PostgreSQL en production, durées de conservation des données.
- **Le schéma de référence sert de test d'acceptation** : à l'étape 6, la base créée par les migrations Drizzle devra être identique à celle produite par le schéma du document.

### Étape 3 — Logique de jeu · 21 décembre 2026 – 3 janvier 2027

Coder les règles comme un module autonome, sans réseau ni base de données.

- Algorithme de coloration, lettres en double comprises, normalisation des saisies, validation des essais, états d'une partie.
- Calcul du jour de jeu (minuit, Europe/Paris), passages à l'heure d'été et d'hiver compris, avec l'API **Temporal** si TypeScript 6 la prend en charge.
- Fonctions placées dans `packages/game`, sans aucune dépendance (ADR-0009), notamment le calcul des couleurs, qui ne sont jamais stockées (voir le modèle de données).
- Développé en TDD avec **Vitest**, avec un objectif de couverture élevé sur ce module : c'est le cœur métier du jeu.

### Étape 4 — Dictionnaire · 4–17 janvier 2027

Construire les listes de mots, données centrales du jeu.

- Choisir une source de dictionnaire français libre, en vérifiant sa licence.
- Script de construction reproductible, qui réutilise la normalisation de la logique de jeu (accents, Ç, Œ, Æ) : exclusion des mots composés, filtre 5–10 lettres, liste des mots acceptés et liste des mots à deviner.
- Liste noire des mots injurieux ou sensibles, versionnée dans le dépôt.
- Méthode de tirage du mot du jour : sans répétition, imprévisible pour les joueurs, mais reproductible pour le serveur. Elle détermine comment la table `daily_words` est remplie (voir le modèle de données).

## Bloc B — Développement de l'Activité

### Étape 5 — Squelette de l'Activité · 18–24 janvier 2027

Faire tourner une première version minimale dans Discord, de bout en bout. Le prototype de l'étape 2 réduit la durée de cette étape.

- Application Discord de **développement**, distincte de celle de production qui sera créée au bloc D.
- Client **React** construit avec **Vite**, connecté à Discord par l'**Embedded App SDK**.
- Authentification OAuth2 : le serveur échange le code contre un jeton, sans jamais exposer le secret au client.
- Accès depuis Discord en local grâce à un tunnel **cloudflared**, et configuration des URL Mappings.
- Jeton de bot de l'application, nécessaire à la vérification des instances (ADR-0010), conservé côté serveur uniquement.
- Nouvel essai du lancement en message privé et en groupe privé, risque ouvert par le prototype.
- Choix du nom affiché : nom global Discord, ou pseudonyme propre au serveur (permission supplémentaire).
- Tunnel cloudflared nommé, à adresse fixe, pour ne plus modifier l'URL Mapping à chaque lancement.
- Critère de fin : deux comptes lancent l'Activité dans un même salon vocal et se voient mutuellement.

### Étape 6 — Serveur de jeu et persistance · 25 janvier – 14 février 2027

Implémenter les règles côté serveur, qui fait autorité.

- Serveur **Node.js** avec **Fastify** et WebSocket (**@fastify/websocket**, basé sur **ws**).
- Base **PostgreSQL 19**, schéma **Drizzle ORM 0.45** conforme au schéma de référence du modèle de données, migrations SQL générées, relues et versionnées (ADR-0012).
- Route `POST /api/token` avec vérification de l'instance auprès de Discord, sessions en base, authentification de chaque connexion WebSocket par son premier message (ADR-0010, [Protocole](protocole.md)).
- Le mot du jour ne quitte jamais le serveur : validation et coloration sont faites côté serveur.
- Sauvegarde de chaque essai par la transaction de référence (verrouillage de la grille, idempotence par `guess_id`), reprise de la grille à la reconnexion.
- Sessions et changement de jour : délai de grâce de 20 secondes, maintien du mot après minuit, reconnexion forcée au deuxième minuit.
- Limitation du débit des messages par joueur, plafond de 20 joueurs par salon, ping de protocole et codes de fermeture définis par le protocole.
- Tests d'intégration sur une vraie base PostgreSQL lancée par **Testcontainers**.

### Étape 7 — Temps réel multijoueur · 15–28 février 2027

Partager la progression entre les joueurs d'un salon.

- Présence des joueurs par salon et par mot du jour.
- Diffusion regroupée : un résumé envoyé à intervalle fixe (de l'ordre de 150 à 250 ms) plutôt qu'un message par touche.
- Filtrage par destinataire : couleurs seules, ou lettres pour les joueurs qui ont fini, selon les règles de visibilité.
- Mode spectateur et bascule automatique quand le joueur observé se déconnecte.
- Diffusion isolée derrière une interface, en mémoire pour l'instant (voir « Anticiper la phase 2 »).

### Étape 8 — Interface · 1–14 mars 2027

Concevoir et réaliser l'interface, qui fera l'objet de son propre document.

- Maquettes, pensées d'abord pour le téléphone, y compris les grilles de 10 lettres.
- Clavier intégré sans accents, affichage des grilles des autres joueurs, accès au mode spectateur.
- Lien vers le code source du jeu, exigé par la licence AGPL (ADR-0003).
- Accessibilité : contrastes suffisants et un mode qui ne repose pas uniquement sur les couleurs (pour les joueurs daltoniens).
- Tests de bout en bout des parcours principaux avec **Playwright**.

### Étape 9 — Classement · 15–21 mars 2027

Fonctionnalité secondaire, développée une fois le cœur du jeu stable.

- Classement par salon et par jour, ordre et temps conformes aux règles, 10 premiers plus sa propre position.
- Affichage du mot réponse pour les joueurs ayant terminé.

### Étape 10 — Bilan intermédiaire · 22–28 mars 2027

Faire le point quand le jeu est complet en environnement de développement.

- Revue de l'avancement, des ADR et de la dette technique.
- Partie de test avec des amis et recueil des retours.
- Révision de ce document, du calendrier et des priorités du bloc C.

## Bloc C — Mise en production

### Étape 11 — Industrialisation · 29 mars – 4 avril 2027

Rendre l'application livrable et exploitable. L'intégration continue de base (typage, lint, tests) existe depuis l'étape 1 ; cette étape la complète.

- Images **Docker** multi-étapes, légères, exécutées sans privilèges root.
- Publication des images dans **GitHub Container Registry**, analyse des vulnérabilités avec **Trivy**.
- Versions publiées sur tag Git, avec versionnage sémantique et changelog générés automatiquement.
- Observabilité : logs structurés avec **Pino**, métriques Prometheus exposées par **prom-client**, sondes `/healthz` et `/readyz`.
- Arrêt propre sur SIGTERM et reconnexion automatique des clients.
- Vérification de l'exécution directe de TypeScript par Node.js en production ; à défaut, regroupement du serveur en un fichier JavaScript (ADR-0009).
- Choix du serveur de fichiers statiques du client web (ADR-0007).

### Étape 12 — Infrastructure de production · 5–18 avril 2027

Déployer sur un serveur décrit entièrement en code.

- Un **VPS** chez un hébergeur européen, dimensionné au plus juste.
- Création du serveur, du pare-feu et des enregistrements DNS avec **OpenTofu** (compatible Terraform).
- Configuration et durcissement du serveur avec **Ansible** : accès SSH par clé uniquement, pare-feu, mises à jour de sécurité automatiques, installation de Docker.
- Exécution avec **Docker Compose**, derrière le reverse proxy **Traefik** qui gère les certificats TLS (Let's Encrypt).
- Secrets chiffrés dans le dépôt avec **SOPS** et **age**, dont le secret OAuth2 et le jeton de bot Discord.
- Image PostgreSQL 19 épinglée à une version exacte (ADR-0013).
- Déploiement continu par **GitHub Actions** : à chaque version publiée, migration de la base puis redémarrage maîtrisé.
- Sauvegardes automatiques de PostgreSQL vers un stockage objet compatible S3, avec une restauration réellement testée.
- Surveillance : alerte si le service est indisponible, et suivi des métriques principales.

### Étape 13 — Tests de charge et de résilience · 19–25 avril 2027

Mesurer les limites réelles au lieu de les supposer.

- Scénarios de charge WebSocket avec **k6** : nombre de salons, joueurs qui tapent en continu, latence ressentie.
- Identification du premier goulot d'étranglement et de la capacité d'une instance.
- Tests de résilience : arrêt brutal du serveur en pleine partie, déploiement en pleine partie, redémarrage de la base.
- Résultats documentés dans le dépôt, avec les chiffres.

## Bloc D — Publication et bilan

### Étape 14 — Conformité · 26 avril – 2 mai 2027

Remplir les obligations légales et celles de Discord avant d'ouvrir le jeu au public.

- Inventaire des données personnelles conservées (identifiants Discord, grilles, appartenance aux salons), durée de conservation, conformité au **RGPD**.
- Rédaction d'une politique de confidentialité et de conditions d'utilisation, exigées pour la vérification par Discord.
- Procédure de suppression des données sur demande d'un joueur (suppression en cascade prévue par le modèle de données), avec révocation de ses sessions.
- Durées de conservation des grilles et des appartenances aux salons, purge des sessions expirées.
- Vérification du respect des conditions et de la politique développeur de Discord.

### Étape 15 — Lancement et vérification Discord · 3–16 mai 2027

Passer du prototype à une application publique. La durée de la vérification par Discord ne dépend pas du projet.

- Création de l'application Discord de **production**, configurée sur l'infrastructure de production.
- Phase de test ouverte à un cercle restreint (amis, associations), correction des retours.
- Demande de vérification de l'application auprès de Discord.
- Fiche de l'App Directory (description, visuels, catégories), puis activation de la Discovery.
- Critère de fin : Dictum est vérifiée et trouvable dans l'App Directory.

### Étape 16 — Bilan de fin de phase 1 · 17–23 mai 2027

Clore la phase et préparer la suite.

- Rétrospective : ce qui a marché, ce qui a coûté plus cher que prévu, ce qu'il faudrait refaire autrement.
- Mise à jour finale de ce document en récit chronologique, avec les liens vers les ADR.
- Chiffres clés pour le CV et les entretiens (capacité mesurée, disponibilité, nombre de salons et de joueurs, délais prévus et réels).
- Liste des adaptations nécessaires pour la phase 2.

## Outils retenus

Les choix suivent trois critères : l'outil est adapté au besoin, il est répandu dans l'industrie, et il resservira en phase 2 ou en entreprise. Chaque ligne est confirmée par un ADR au moment de son adoption.

| Outil                              | Usage                                           | Pourquoi ce choix                                                                                                                                          | Alternative écartée                                                                                                          |
| ---------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| TypeScript                         | Langage du client et du serveur                 | Un seul langage et des types partagés : le protocole client–serveur est vérifié à la compilation. L'Embedded App SDK est lui-même en TypeScript.           | Go côté serveur : performant, mais deux langages et pas de types partagés.                                                   |
| pnpm workspaces                    | Monorepo client / serveur / partagé             | Rapide, strict sur les dépendances, gestion native des sous-projets.                                                                                       | Plusieurs dépôts : synchronisation des versions pénible.                                                                     |
| React + Vite                       | Client de l'Activité                            | Bibliothèque d'interface la plus répandue, Vite est le standard actuel pour le build.                                                                      | Svelte : léger, mais moins demandé sur le marché.                                                                            |
| Fastify + ws                       | Serveur HTTP et WebSocket                       | Performant, validation et logs intégrés ; WebSocket « brut » pour maîtriser et mesurer le protocole.                                                       | Socket.IO ou Colyseus : pratiques, mais masquent le protocole qu'on veut justement concevoir.                                |
| Zod                                | Schémas des messages                            | Un même schéma donne le type et la validation à l'exécution.                                                                                               | Validation manuelle : source d'erreurs.                                                                                      |
| PostgreSQL 19                      | Données durables                                | Standard du marché, accessible en réseau, donc prêt pour plusieurs instances en phase 2. Version la plus récente, pour la durée de maintenance (ADR-0013). | SQLite : bloquant dès qu'on a plusieurs serveurs ; PostgreSQL 18 : plus éprouvé, mais migration de version majeure plus tôt. |
| Drizzle ORM 0.45                   | Requêtes et migrations                          | Proche du SQL, typé, sans génération de code, migrations SQL versionnées (ADR-0012).                                                                       | Prisma 7 : très répandu, mais génération de code et éloigné du SQL ; Drizzle 1.0 : encore en release candidate.              |
| Vitest, Testcontainers, Playwright | Tests unitaires, d'intégration, de bout en bout | Standards actuels de l'écosystème ; Testcontainers teste contre une vraie base.                                                                            | Jest : plus lent avec TypeScript et Vite.                                                                                    |
| GitHub + GitHub Actions            | Code, suivi, CI/CD, registre d'images           | Visible par les recruteurs, tout est intégré au même endroit.                                                                                              | GitLab : excellent, mais moins visible pour un portfolio.                                                                    |
| Docker + Docker Compose            | Exécution en développement et en production     | Standard de fait ; les images seront reprises telles quelles par Kubernetes en phase 2.                                                                    | Exécution directe sur le serveur : non reproductible.                                                                        |
| Traefik                            | Reverse proxy et TLS                            | Configuration automatique à partir des conteneurs Docker ; c'est aussi le contrôleur d'entrée par défaut de K3s en phase 2.                                | Caddy : plus simple, mais sans continuité avec la phase 2.                                                                   |
| OpenTofu                           | Création de l'infrastructure                    | Infrastructure as code au standard Terraform, sous licence libre.                                                                                          | Terraform : même langage, licence plus restrictive (à arbitrer).                                                             |
| Ansible                            | Configuration des serveurs                      | Standard répandu, sans agent, réutilisable pour préparer les nœuds de la phase 2.                                                                          | Scripts shell : non idempotents, difficiles à maintenir.                                                                     |
| SOPS + age                         | Secrets chiffrés dans Git                       | Simple, sans serveur à gérer, et compatible avec le GitOps de la phase 2.                                                                                  | Vault : surdimensionné pour un seul serveur.                                                                                 |
| Pino + prom-client                 | Logs et métriques                               | Formats standards (JSON, Prometheus) collectés tels quels en phase 2.                                                                                      | Logs en texte libre : inexploitables à grande échelle.                                                                       |
| Trivy                              | Analyse de sécurité des images                  | Libre, rapide, très répandu en CI.                                                                                                                         | Aucune analyse : risque non maîtrisé.                                                                                        |
| k6                                 | Tests de charge                                 | Scénarios scriptables, gestion native des WebSockets, résultats chiffrés.                                                                                  | Artillery : proche, moins répandu.                                                                                           |
| cloudflared                        | Tunnel de développement                         | Gratuit, utilisé par le guide officiel de Discord pour développer une Activité.                                                                            | ngrok : limites de la version gratuite.                                                                                      |

## Points à arbitrer

Ces questions sont tranchées par un ADR à l'étape indiquée.

| Question                                | Options                                                                                                    | Étape            |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------- |
| Calcul du jour de jeu                   | API Temporal (si les types de TypeScript 6 la couvrent) ou bibliothèque de dates                           | 3                |
| Source du dictionnaire                  | Listes françaises libres, à comparer selon leur licence et leur couverture des formes conjuguées           | 4                |
| Remplissage de `daily_words`            | Calcul reproductible ou liste préparée à l'avance, règle de non-répétition des mots                        | 4                |
| Lancement en message privé              | À réessayer ; à défaut, Dictum se limite aux serveurs Discord                                              | 5                |
| Nom affiché des joueurs                 | Nom global Discord, ou pseudonyme propre au serveur (permission supplémentaire)                            | 5                |
| Environnement intermédiaire             | Un environnement de préproduction en plus du développement et de la production, ou non                     | 10               |
| Exécution de TypeScript en production   | Exécution directe par Node.js, ou serveur regroupé en un fichier JavaScript                                | 11               |
| Serveur de fichiers statiques du client | À choisir pour le conteneur du client web                                                                  | 11               |
| Suivi des erreurs applicatives          | Service dédié (type Sentry) ou logs seuls                                                                  | 11               |
| Outil d'infrastructure as code          | OpenTofu ou Terraform                                                                                      | 12               |
| Hébergeur du VPS                        | Fournisseurs européens à comparer sur le prix, l'API et la région                                          | 12               |
| Surveillance                            | Prometheus et Grafana auto-hébergés, offre gratuite d'un service hébergé, ou simple sonde de disponibilité | 12               |
| Nom de domaine et budget mensuel        | À définir                                                                                                  | 12               |
| Format des messages                     | JSON (actuel), ou binaire si les tests de charge le justifient                                             | 13               |
| Durées de conservation des données      | À fixer avec la conformité RGPD                                                                            | 14               |
| Disponibilité du nom « Dictum »         | Vérification INPI et EUIPO, classes 9, 28 et 41                                                            | Avant l'étape 15 |
| Relier Claude à GitHub                  | Pour simplifier la livraison des fichiers, notamment ceux de `.github`                                     | Au besoin        |

### Points tranchés

| Question                   | Décision                                                       | Étape |
| -------------------------- | -------------------------------------------------------------- | ----- |
| Hypothèses liées à Discord | Vérifiées par le prototype, sauf le lancement en message privé | 2     |
| Découpage du monorepo      | `packages/game` et `packages/protocol` (ADR-0009)              | 2     |
| Outil d'accès à la base    | Drizzle ORM 0.45 (ADR-0012)                                    | 2     |
| Ordre des étapes 3 et 4    | Logique de jeu, puis dictionnaire                              | 2     |
| Version de PostgreSQL      | PostgreSQL 19 (ADR-0013)                                       | 2     |

## Historique des versions

| Version | Date             | Changements                                                                                                                                                             |
| ------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.4     | 18 décembre 2026 | Étape 2 terminée et bilan. Étapes 3 à 14 précisées par les décisions de conception. Points tranchés séparés des points ouverts.                                         |
| 0.3     | 6 décembre 2026  | Étape 1 terminée et bilan. Calendrier prévisionnel jusqu'à fin mai 2027. Étapes « Logique de jeu » et « Dictionnaire » inversées, prototype Discord ajouté à l'étape 2. |
| 0.2     | 5 décembre 2026  | Avancement de l'étape 1 : socle technique, CI et protection de `main` en place. TypeScript 6 retenu (ADR-0005).                                                         |
| 0.1     | 5 décembre 2026  | Première version : ligne directrice en 17 étapes et choix d'outils initiaux.                                                                                            |
