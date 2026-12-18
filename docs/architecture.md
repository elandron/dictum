# Architecture

Dernière mise à jour : 12 décembre 2026

Ce document décrit l'architecture de Dictum en phase 1, selon le modèle [C4](https://c4model.com/) : le contexte, puis les conteneurs, puis les composants du serveur de jeu. Les choix structurants renvoient à leur ADR, et aux mesures du [prototype Discord](prototype-discord.md) qui les justifient. Les règles fonctionnelles sont celles des [Règles du jeu](regles-du-jeu.md), les échanges entre client et serveur sont spécifiés dans le [protocole](protocole.md), et les données durables dans le [modèle de données](modele-de-donnees.md).

## Principes directeurs

- **Le serveur fait autorité.** Le mot du jour, la validation des essais et la coloration ne sont calculés que par le serveur. Le client affiche et transmet des intentions.
- **Chaque destinataire ne reçoit que ce qu'il a le droit de voir.** Le filtrage a lieu côté serveur, avant tout envoi, selon les règles de visibilité.
- **L'état durable est séparé de l'état éphémère.** Le serveur de jeu peut être redémarré à tout moment sans perte (voir « Répartition de l'état »).
- **Discord n'est sollicité qu'au lancement.** Une fois le joueur authentifié, le jeu fonctionne sans appel à l'API de Discord ([ADR-0008](adr/0008-jetons-de-session-dictum.md)).

## Niveau 1 — Contexte

Dictum est une Activité Discord : le joueur n'y accède jamais directement, mais toujours à travers son client Discord.

```mermaid
flowchart TB
    joueur["Joueur<br/>ordinateur, navigateur ou téléphone"]
    discord["Discord<br/>affiche l'Activité dans une iframe<br/>et relaie toutes ses requêtes"]
    dictum["Dictum<br/>jeu du mot du jour"]
    api["API Discord<br/>OAuth2 et identité"]

    joueur -->|"lance l'Activité et joue"| discord
    discord -->|"HTTPS et WebSocket via le proxy"| dictum
    dictum -->|"échange du code, identité du joueur"| api
```

| Élément     | Rôle                                                                                                                                                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Joueur      | Utilisateur Discord, identifié par son compte                                                                                                                                                                                 |
| Discord     | Héberge l'Activité dans une iframe. Toutes les requêtes passent par son proxy (`<client_id>.discordsays.com/.proxy/…`), qui retire le préfixe `/.proxy` et les relaie vers l'URL configurée dans le portail développeur       |
| API Discord | Échange du code OAuth2 contre un jeton, identité du joueur, et vérification que le joueur participe bien à l'instance annoncée ([ADR-0010](adr/0010-verification-instance-et-sessions.md)). Sollicitée une fois par lancement |

## Niveau 2 — Conteneurs

```mermaid
flowchart LR
    proxy["Proxy Discord<br/>discordsays.com"]
    api["API Discord"]

    subgraph prod["Serveur de production"]
        traefik["Traefik<br/>reverse proxy, TLS"]
        client["Client web<br/>React, fichiers statiques"]
        serveur["Serveur de jeu<br/>Node.js, Fastify, WebSocket"]
        db[("PostgreSQL<br/>données durables")]
    end

    proxy -->|"HTTPS"| traefik
    traefik -->|"/"| client
    traefik -->|"/api et /ws"| serveur
    serveur -->|"SQL"| db
    serveur -->|"OAuth2"| api
```

| Conteneur      | Technologie                                               | Rôle                                                                                                                                                           |
| -------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Traefik        | Traefik                                                   | Point d'entrée unique : certificats TLS, aiguillage selon le chemin (`/api` et `/ws` vers le serveur de jeu, le reste vers le client web)                      |
| Client web     | React et Vite, servi par un serveur de fichiers statiques | L'interface de l'Activité, exécutée dans l'iframe de Discord. Conteneur distinct du serveur de jeu ([ADR-0007](adr/0007-client-dans-un-conteneur-distinct.md)) |
| Serveur de jeu | Node.js, Fastify, WebSocket (`ws`)                        | Authentification, règles du jeu, présence, diffusion en temps réel                                                                                             |
| PostgreSQL     | PostgreSQL                                                | Données durables : grilles, essais, appartenance aux salons, mots du jour, sessions                                                                            |

Le client web et le serveur de jeu partagent les schémas et les types du protocole (`packages/protocol`), vérifiés à la compilation. Les règles du jeu vivent dans un package sans aucune dépendance (`packages/game`), utilisé par le serveur. Le découpage et le sens des dépendances sont fixés par l'[ADR-0009](adr/0009-decoupage-du-monorepo.md).

## Niveau 3 — Composants du serveur de jeu

```mermaid
flowchart TB
    http["Route POST /api/token"]
    ws["Connexions WebSocket /ws"]
    api["API Discord"]
    db[("PostgreSQL")]

    subgraph serveur["Serveur de jeu"]
        passerelle["Passerelle WebSocket"]
        auth["Authentification"]
        presence["Présence et sessions"]
        partie["Service de partie"]
        moteur["Moteur de jeu<br/>packages/game"]
        mot["Mot du jour"]
        visibilite["Visibilité"]
        diffusion["Diffusion"]
        persistance["Persistance"]
    end

    http --> auth
    auth --> api
    auth --> persistance
    ws --> passerelle
    passerelle -->|"vérifie le jeton"| auth
    passerelle --> presence
    passerelle -->|"messages de jeu"| partie
    partie --> moteur
    partie --> mot
    partie --> persistance
    partie --> diffusion
    presence --> diffusion
    diffusion --> visibilite
    diffusion -->|"envoi par destinataire"| passerelle
    persistance --> db
```

| Composant            | Responsabilité                                                                                                                                                                                                                                                |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Passerelle WebSocket | Cycle de vie des connexions, ping de protocole pour détecter les coupures silencieuses, limitation de débit par joueur, validation des messages entrants par les schémas du protocole                                                                         |
| Authentification     | Échange du code OAuth2, vérification de l'identité et de l'instance auprès de Discord, émission et vérification des jetons de session de Dictum ([ADR-0008](adr/0008-jetons-de-session-dictum.md), [ADR-0010](adr/0010-verification-instance-et-sessions.md)) |
| Présence et sessions | Joueurs connectés par salon et par mot du jour, délai de grâce de 20 s, plafond de 20 joueurs par salon, maintien du mot après minuit et reconnexion forcée au deuxième minuit                                                                                |
| Service de partie    | Orchestration d'une action de jeu : charge la grille, fait valider l'essai par le moteur, enregistre le résultat, déclenche la diffusion                                                                                                                      |
| Moteur de jeu        | Règles pures : normalisation, validation, coloration, calcul du jour de jeu. Aucune dépendance au réseau ni à la base de données                                                                                                                              |
| Mot du jour          | Dictionnaire embarqué et choix du mot de chaque jour de jeu                                                                                                                                                                                                   |
| Visibilité           | Pour chaque destinataire, calcule la vue à laquelle il a droit : couleurs seules, ou lettres pour un joueur qui a terminé, et uniquement les joueurs du même salon et du même mot                                                                             |
| Diffusion            | Regroupe les changements et envoie un résumé à intervalle fixe. Placée derrière une interface : en mémoire en phase 1, sur un bus de messages partagé en phase 2                                                                                              |
| Persistance          | Accès à PostgreSQL avec Drizzle ORM ([ADR-0012](adr/0012-drizzle-orm.md)). Seul composant qui connaît le schéma de la base, spécifié dans le [modèle de données](modele-de-donnees.md)                                                                        |

### Exemple : le traitement d'un essai

```mermaid
sequenceDiagram
    participant C as Client du joueur
    participant P as Passerelle
    participant S as Service de partie
    participant M as Moteur de jeu
    participant B as Persistance
    participant D as Diffusion
    participant A as Autres joueurs du salon

    C->>P: essai « CREEE »
    P->>P: connexion authentifiée ? débit respecté ? message valide ?
    P->>S: essai du joueur
    S->>B: charge la grille du jour
    S->>M: valide et colore
    M-->>S: couleurs (ou mot refusé)
    S->>B: enregistre l'essai
    S-->>C: résultat de l'essai
    S->>D: la grille du joueur a changé
    D-->>A: résumé suivant, filtré par destinataire
```

Le mot du jour ne quitte jamais le serveur : le client ne reçoit que des couleurs, et le mot réponse seulement une fois sa partie terminée.

## Répartition de l'état

| Donnée                                                                  | Emplacement                                                            | Après un redémarrage du serveur                       |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------- |
| Grilles et essais validés                                               | PostgreSQL                                                             | Conservés                                             |
| Appartenance des joueurs aux salons, par jour                           | PostgreSQL                                                             | Conservée                                             |
| Mots du jour                                                            | PostgreSQL (`daily_words`), mode de remplissage décidé à l'étape 4     | Conservés                                             |
| Sessions des joueurs (empreinte du jeton, salon vérifié, jour attribué) | PostgreSQL ([ADR-0010](adr/0010-verification-instance-et-sessions.md)) | Conservées                                            |
| Connexions WebSocket                                                    | Mémoire du serveur                                                     | Perdues : les clients se reconnectent automatiquement |
| Saisie en cours (lettres non validées)                                  | Mémoire du serveur                                                     | Perdue, conformément aux règles du jeu                |
| Présence et file d'affichage par salon                                  | Mémoire du serveur                                                     | Reconstituée à mesure que les clients se reconnectent |

À chaque (re)connexion, le client reçoit l'état complet dont il a besoin. Un redémarrage du serveur se traduit donc pour les joueurs par une brève reconnexion, sans perte de partie.

## Déploiement

### Développement

```mermaid
flowchart LR
    discord["Client Discord"] --> proxy["Proxy Discord"]
    proxy --> tunnel["Tunnel cloudflared"]

    subgraph poste["Poste de développement (WSL)"]
        vite["Vite<br/>client, port 5173"]
        serveur["Serveur de jeu<br/>port 3001"]
        db[("PostgreSQL<br/>Docker Compose")]
    end

    tunnel --> vite
    vite -->|"/api et /ws"| serveur
    serveur --> db
```

- Vite sert le client et relaie `/api` et `/ws` vers le serveur de jeu : un seul tunnel suffit.
- Le rechargement à chaud de Vite ne traverse pas le proxy de Discord : il est désactivé.
- L'application Discord de développement (« Dictum (dev) ») est distincte de celle de production.

### Production

La production tourne sur un seul serveur (VPS), décrit en code, avec Docker Compose. Les détails seront fixés aux étapes 11 et 12.

- Traefik reçoit tout le trafic du proxy de Discord et aiguille selon le chemin.
- Le client web et le serveur de jeu sont deux images distinctes, publiées dans un registre et déployables indépendamment.
- PostgreSQL est sauvegardé automatiquement vers un stockage externe.

En phase 2, ces conteneurs migreront tels quels vers une plateforme Kubernetes. Le seul composant à adapter sera la diffusion, qui passera d'une implémentation en mémoire à un bus de messages partagé entre plusieurs instances du serveur de jeu.

## Ce qui découle du prototype

| Constat du prototype                                                                 | Conséquence dans l'architecture                                                                 |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Une coupure sur mobile est silencieuse : l'Activité se fige sans fermer la connexion | Ping de protocole dans la passerelle, délai de grâce compté à partir de la détection            |
| La liste des participants de Discord ne reflète pas la connexion                     | La présence est suivie par le serveur, d'après ses propres connexions                           |
| Une reconnexion doit s'authentifier à nouveau                                        | Jeton de session présenté à chaque connexion ([ADR-0008](adr/0008-jetons-de-session-dictum.md)) |
| L'adresse IP des joueurs n'est pas visible                                           | Limitation de débit par identité Discord                                                        |
| Le serveur Discord (`guildId`) n'est pas garanti hors d'un serveur                   | Le salon (`channelId`) est la seule clé de regroupement                                         |
| Latence médiane d'environ 30 ms via le proxy                                         | Diffusion regroupée toutes les 150 à 250 ms, sans optimisation particulière                     |
