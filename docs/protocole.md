# Protocole client–serveur

Dernière mise à jour : 12 décembre 2026 · Version du protocole : 1

Ce document spécifie les échanges entre le client de l'Activité et le serveur de jeu : l'authentification par HTTP, puis le dialogue en temps réel par WebSocket. Il applique les [Règles du jeu](regles-du-jeu.md), s'appuie sur l'[architecture](architecture.md) et sur les mesures du [prototype Discord](prototype-discord.md). Ses principes sont fixés par l'[ADR-0010](adr/0010-verification-instance-et-sessions.md) et l'[ADR-0011](adr/0011-principes-du-protocole.md).

Les noms de messages, de champs et de codes sont des identifiants de code : ils sont en anglais. Les messages sont définis par des schémas Zod dans `packages/protocol`, qui fournissent à la fois les types et la validation.

## Vue d'ensemble

```mermaid
sequenceDiagram
    participant C as Client (Activité)
    participant S as Serveur de jeu
    participant D as API Discord

    Note over C: Lancement : le SDK fournit instanceId
    C->>C: authorize() : code OAuth2
    C->>S: POST /api/token { code, instanceId }
    S->>D: échange du code contre un jeton d'accès
    S->>D: identité du joueur (GET /users/@me)
    S->>D: instance active (GET activity-instances, jeton du bot)
    S->>S: vérifie que le joueur est dans l'instance, crée la session
    S-->>C: { accessToken, sessionToken, expiresAt }
    C->>C: authenticate(accessToken) auprès du SDK
    C->>S: ouverture WebSocket /ws
    C->>S: auth { sessionToken, protocolVersion }
    S-->>C: ready (état complet)
    loop Partie
        C->>S: input, guess, viewGrid
        S-->>C: guessResult, grid
        S-->>C: room (au plus toutes les 200 ms, si la vue a changé)
    end
```

## Authentification

### `POST /api/token`

Appelée une fois par lancement de l'Activité.

**Requête**

```json
{ "code": "<code OAuth2 obtenu par authorize()>", "instanceId": "<sdk.instanceId>" }
```

**Traitement par le serveur**

1. Échange du code contre un jeton d'accès Discord.
2. Lecture de l'identité du joueur avec ce jeton : identifiant, nom affiché, avatar.
3. Lecture de l'instance active auprès de l'API Discord, avec le jeton du bot de l'application.
4. Vérification que l'identifiant du joueur figure dans la liste des utilisateurs de l'instance.
5. Création d'une session attachée au joueur, à l'instance et au salon (`channel_id` de l'instance, plus `guild_id` s'il existe). Le salon provient de Discord, jamais du client.
6. Le jeton d'accès Discord n'est pas conservé : il est renvoyé au client, qui en a besoin pour `authenticate`.

**Réponse en cas de succès (200)**

```json
{
  "accessToken": "<jeton d'accès Discord, pour le SDK>",
  "sessionToken": "<jeton de session Dictum>",
  "expiresAt": "2026-12-14T21:05:00.000Z"
}
```

**Erreurs**

| Statut | Cas                                                 | Réaction du client                                        |
| ------ | --------------------------------------------------- | --------------------------------------------------------- |
| 400    | Requête mal formée                                  | Erreur interne affichée                                   |
| 401    | Code OAuth2 refusé par Discord                      | Relancer `authorize()`                                    |
| 403    | Le joueur ne fait pas partie de l'instance indiquée | Message d'erreur, pas de nouvelle tentative               |
| 429    | Trop de demandes pour ce joueur                     | Nouvelle tentative après le délai indiqué (`Retry-After`) |
| 503    | API Discord indisponible                            | Nouvelle tentative avec délai croissant                   |

### Sessions

| Propriété                 | Valeur                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Jeton                     | 32 octets aléatoires, encodés en base64url                                                                 |
| Stockage                  | Seule l'empreinte SHA-256 du jeton est enregistrée : une fuite de la base ne révèle aucun jeton utilisable |
| Durée de validité         | 48 h, soit la durée maximale d'une session selon les règles (du jour J jusqu'au deuxième minuit)           |
| Révocation                | Possible à tout moment (suppression des données d'un joueur, incident)                                     |
| Une session par lancement | Chaque lancement de l'Activité crée une nouvelle session ; les reconnexions réutilisent celle en cours     |

## Connexion WebSocket

### Établissement

- Adresse : `wss://<client_id>.discordsays.com/.proxy/ws`, relayée vers `/ws` sur le serveur.
- Le premier message doit être `auth`, envoyé dans les **5 secondes**. Le jeton n'est jamais placé dans l'URL : les URL sont enregistrées par les proxys intermédiaires.
- Tant que la connexion n'est pas authentifiée, tout autre message est ignoré.

### Choix du jour de jeu à l'authentification

Le serveur détermine sur quel mot du jour joue la connexion, selon les règles du jeu :

| Situation                                                             | Jour attribué                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Première connexion de la session                                      | Le jour de jeu en cours                                                  |
| Reconnexion moins de 20 s après la dernière coupure                   | Le jour déjà attribué à la session, même si minuit est passé entre-temps |
| Reconnexion plus de 20 s après la dernière coupure                    | Le jour de jeu en cours (équivaut à un nouveau lancement)                |
| Le jour attribué a plus d'un jour de retard (deuxième minuit franchi) | Le jour de jeu en cours                                                  |

Au deuxième minuit, le serveur ferme les connexions concernées avec le code `4005`. Le client se reconnecte aussitôt et reçoit le nouveau mot.

### Capacité du salon

Si 20 joueurs sont déjà connectés dans le salon, la connexion est fermée avec le code `4003` et le client affiche « salon complet ».

## Messages du client vers le serveur

| Message    | Champs                            | Rôle                                                                                       |
| ---------- | --------------------------------- | ------------------------------------------------------------------------------------------ |
| `auth`     | `sessionToken`, `protocolVersion` | Authentifie la connexion. Toujours le premier message                                      |
| `input`    | `text`                            | Saisie en cours : lettres A à Z, au plus la longueur du mot. Envoyée à chaque modification |
| `guess`    | `guessId`, `word`                 | Propose un mot. `guessId` est un identifiant unique généré par le client (UUID)            |
| `viewGrid` | `playerId`                        | Demande la grille d'un joueur du classement qui n'est pas connecté                         |
| `ping`     | `sentAt`                          | Vérifie que la connexion est vivante (voir « Détection des coupures »)                     |

```json
{ "type": "guess", "guessId": "8f14e45f-ceea-467a-9f3a-5d3c1b9e1e01", "word": "CREEE" }
```

### Idempotence des essais

Un essai peut être envoyé deux fois : la connexion coupe après l'envoi, avant la réponse, et le client renvoie l'essai à la reconnexion. Le serveur enregistre le `guessId` de chaque essai accepté. S'il reçoit un `guessId` déjà traité, il renvoie le même `guessResult` sans rien enregistrer ni décompter.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Serveur

    C->>S: guess { guessId: g1, word: CREEE }
    S->>S: enregistre l'essai g1
    S--xC: guessResult (perdu : la connexion coupe)
    Note over C,S: Reconnexion et authentification
    C->>S: guess { guessId: g1, word: CREEE }
    S->>S: g1 déjà traité : rien n'est décompté
    S-->>C: guessResult identique au premier
```

Le client conserve donc en mémoire les essais envoyés sans réponse, et les renvoie après chaque reconnexion.

## Messages du serveur vers le client

| Message       | Envoyé                                                                      | Contenu                                                                  |
| ------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `ready`       | Une fois, après une authentification réussie                                | L'état complet : joueur, jour de jeu, sa grille, la vue du salon         |
| `room`        | Au plus toutes les 200 ms, uniquement si la vue de ce destinataire a changé | La vue complète du salon, filtrée pour ce destinataire                   |
| `guessResult` | En réponse à `guess`                                                        | Couleurs de l'essai, état de la partie, mot réponse si elle est terminée |
| `grid`        | En réponse à `viewGrid`                                                     | La grille demandée, filtrée pour ce destinataire                         |
| `error`       | En réponse à un message refusé                                              | Code d'erreur, et `guessId` s'il s'agit d'un essai                       |
| `pong`        | En réponse à `ping`                                                         | Le `sentAt` reçu                                                         |

Le classement (`leaderboard`) sera spécifié avec sa fonctionnalité, à l'étape 9.

### `ready`

```json
{
  "type": "ready",
  "self": { "playerId": "1003…", "displayName": "Joueur A" },
  "day": { "date": "2026-12-12", "wordLength": 5, "maxGuesses": 6 },
  "grid": {
    "status": "playing",
    "guesses": [
      { "word": "CREEE", "colors": ["absent", "present", "present", "absent", "correct"] }
    ],
    "answer": null
  },
  "room": { "players": [] }
}
```

`grid.answer` ne contient le mot réponse que si la partie du joueur est terminée.

### `guessResult`

```json
{
  "type": "guessResult",
  "guessId": "8f14e45f-ceea-467a-9f3a-5d3c1b9e1e01",
  "colors": ["absent", "present", "present", "absent", "correct"],
  "status": "playing",
  "guessesLeft": 5,
  "answer": null
}
```

`colors` contient une valeur par lettre : `correct` (vert), `present` (jaune) ou `absent` (gris). `status` vaut `playing`, `won` ou `lost`.

### `room`

La vue du salon contient les joueurs **connectés** du même salon qui jouent **le même mot du jour** que le destinataire, sans le destinataire lui-même.

```json
{
  "type": "room",
  "players": [
    {
      "playerId": "1511…",
      "displayName": "Joueur B",
      "arrival": 2,
      "status": "playing",
      "guesses": [{ "colors": ["absent", "absent", "present", "absent", "absent"] }],
      "input": { "length": 3 }
    }
  ]
}
```

| Champ              | Toujours présent | Seulement si la partie du destinataire est terminée |
| ------------------ | ---------------- | --------------------------------------------------- |
| `guesses[].colors` | Oui              |                                                     |
| `guesses[].word`   |                  | Oui                                                 |
| `input.length`     | Oui              |                                                     |
| `input.text`       |                  | Oui                                                 |

`arrival` donne l'ordre d'arrivée dans le salon, utilisé par l'interface pour choisir les grilles affichées. Le choix du joueur observé en mode spectateur est entièrement géré par le client : il dispose déjà de toutes les grilles des joueurs connectés.

### `grid`

Réponse à `viewGrid`, pour consulter la grille d'un joueur du classement qui n'est pas connecté. Même format qu'une entrée de `room`, avec les mêmes règles de visibilité. Le serveur refuse (`error` avec le code `FORBIDDEN`) si le joueur demandé n'appartient pas au salon du destinataire pour ce jour, ou joue un autre mot du jour.

## Règles de visibilité

Le serveur construit **chaque** message pour **chaque** destinataire. Aucun message n'est diffusé tel quel à plusieurs joueurs. Ce tableau reprend celui des règles du jeu, traduit en champs du protocole.

| Information                                        | Partie en cours             | Partie terminée                       |
| -------------------------------------------------- | --------------------------- | ------------------------------------- |
| Sa propre grille (lettres et couleurs)             | `ready.grid`, `guessResult` | Idem                                  |
| Couleurs des essais des autres                     | `room`, `grid` : `colors`   | Idem                                  |
| Nombre de lettres tapées par les autres            | `room` : `input.length`     | Idem                                  |
| Lettres des essais et de la saisie des autres      | Jamais envoyées             | `room`, `grid` : `word`, `input.text` |
| Mot réponse                                        | Jamais envoyé               | `answer`                              |
| Joueurs d'un autre salon ou d'un autre mot du jour | Jamais envoyés              | Jamais envoyés                        |

## Erreurs et fermetures

### Codes d'erreur (`error.code`)

| Code              | Cas                                                                             |
| ----------------- | ------------------------------------------------------------------------------- |
| `INVALID_MESSAGE` | Message illisible, de type inconnu ou ne respectant pas son schéma              |
| `UNKNOWN_WORD`    | Le mot proposé n'est pas dans la liste des mots acceptés (aucun essai consommé) |
| `INVALID_LENGTH`  | Le mot proposé n'a pas la longueur du mot du jour                               |
| `GAME_OVER`       | La partie du joueur est déjà terminée                                           |
| `RATE_LIMITED`    | Limite de débit dépassée : le message est ignoré                                |
| `FORBIDDEN`       | Demande non autorisée par les règles de visibilité                              |
| `NOT_FOUND`       | Joueur demandé introuvable                                                      |

### Codes de fermeture WebSocket

| Code   | Signification                                            | Réaction du client                                          |
| ------ | -------------------------------------------------------- | ----------------------------------------------------------- |
| `1001` | Arrêt du serveur (déploiement, maintenance)              | Reconnexion avec délai croissant                            |
| `1011` | Erreur interne du serveur                                | Reconnexion avec délai croissant                            |
| `4001` | Authentification absente, trop tardive ou jeton invalide | Nouvelle authentification OAuth2 (`POST /api/token`)        |
| `4002` | Session expirée ou révoquée                              | Nouvelle authentification OAuth2                            |
| `4003` | Salon complet (20 joueurs connectés)                     | Message « salon complet », pas de reconnexion automatique   |
| `4004` | Version du protocole incompatible                        | Rechargement de l'Activité pour obtenir la nouvelle version |
| `4005` | Changement de jour forcé (deuxième minuit)               | Reconnexion immédiate                                       |
| `4006` | Abus de débit répété                                     | Pas de reconnexion automatique                              |

**Reconnexion avec délai croissant** : 1 s, 2 s, 4 s, 8 s… jusqu'à 30 s au maximum, avec une variation aléatoire de ±20 %. Sans cette variation, tous les clients coupés par un déploiement se reconnecteraient au même instant.

## Détection des coupures

| Sens             | Mécanisme                                                                                   | Délai de détection |
| ---------------- | ------------------------------------------------------------------------------------------- | ------------------ |
| Serveur → client | Ping de protocole WebSocket toutes les 5 s ; connexion fermée après deux pings sans réponse | 5 à 10 s           |
| Client → serveur | Message `ping` toutes les 10 s ; reconnexion si aucun `pong` en 5 s                         | 5 à 15 s           |

Le second mécanisme est nécessaire parce qu'un navigateur ne voit pas les pings de protocole : sans lui, le client ne saurait pas qu'un serveur ne répond plus. Le délai de grâce de 20 s se compte à partir de la coupure détectée par le serveur ([prototype](prototype-discord.md), Q4).

## Limites

| Limite                 | Valeur                                | Dépassement               |
| ---------------------- | ------------------------------------- | ------------------------- |
| Taille d'un message    | 4 Kio                                 | Connexion fermée (`1009`) |
| Messages par connexion | 30 par seconde                        | `RATE_LIMITED`            |
| `input`                | 20 par seconde                        | `RATE_LIMITED`            |
| `guess`                | 2 par seconde                         | `RATE_LIMITED`            |
| `viewGrid`             | 5 par seconde                         | `RATE_LIMITED`            |
| Abus                   | Plus de 3 fois la limite pendant 10 s | Fermeture `4006`          |
| `POST /api/token`      | 10 par minute et par joueur           | `429`                     |

Les limites s'appliquent par joueur authentifié, l'adresse IP des joueurs n'étant pas visible ([prototype](prototype-discord.md)). Leurs valeurs seront ajustées après les tests de charge (étape 13).

## Versions

- Le client annonce `protocolVersion` dans `auth`. La version actuelle est **1**.
- Le serveur n'accepte que sa propre version. Toute autre est refusée avec le code `4004`, et le client se recharge.
- Toute modification incompatible du protocole incrémente la version et met à jour ce document.
