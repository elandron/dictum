# ADR-0010 : Vérifier l'instance Discord et stocker les sessions en base

- **Statut** : Accepté
- **Date** : 2026-12-12
- **Précise** : l'[ADR-0008](0008-jetons-de-session-dictum.md)

## Contexte

L'ADR-0008 a établi que Dictum émet son propre jeton de session après l'authentification OAuth2, et a laissé son format ouvert. Un second problème est apparu en concevant le protocole : le salon d'un joueur est connu du client par le SDK, mais un client modifié peut annoncer n'importe quel salon. Le salon détermine pourtant le classement où apparaît le joueur, et les grilles qu'il peut observer.

L'API de Discord permet à un backend de lire une instance active d'Activité (`GET /applications/{application_id}/activity-instances/{instance_id}`, avec le jeton du bot de l'application). La réponse contient le salon de l'instance (`location.channel_id`, et `location.guild_id` le cas échéant) et la liste des utilisateurs qui y participent. La documentation de Discord recommande cette vérification avant de laisser un client participer.

## Options envisagées

**Origine du salon**

1. **Le client annonce son salon** : simple, mais falsifiable.
2. **Le serveur vérifie l'instance auprès de Discord** au moment de l'authentification, et attache le salon obtenu à la session.

**Format du jeton de session**

1. **Jeton aléatoire, dont seule l'empreinte est stockée en base** : vérification par une lecture en base, révocable à tout moment.
2. **Jeton signé (JWT)** : vérifiable sans base, mais impossible à révoquer avant son expiration sans ajouter une liste de révocation.

## Décision

- **Le salon est vérifié par le serveur.** Lors de `POST /api/token`, le client transmet son `instanceId`. Le serveur lit l'instance auprès de Discord, vérifie que le joueur en fait partie, et attache à la session le salon donné par Discord. Le salon n'est jamais lu dans un message du client.
- **Le jeton de session est aléatoire** (32 octets), et seule son empreinte SHA-256 est stockée en base, avec le joueur, l'instance, le salon, le jour de jeu attribué et la date d'expiration. Durée de validité : 48 heures, la durée maximale d'une session selon les règles du jeu.

## Conséquences

- L'application Discord doit disposer d'un **jeton de bot**, un nouveau secret à protéger comme le secret OAuth2, côté serveur uniquement.
- La vérification ne coûte qu'un appel à l'API de Discord par lancement : les reconnexions n'utilisent que la session.
- Les sessions sont révocables, ce qui est nécessaire pour supprimer les données d'un joueur (étape 14).
- Une fuite de la base ne donne accès à aucune session, puisque seules les empreintes y sont stockées.
- La vérification à chaque connexion WebSocket demande une lecture en base, négligeable au regard du nombre de connexions.
- Si l'API de Discord est indisponible, un nouveau lancement est impossible, mais les joueurs déjà connectés continuent de jouer et de se reconnecter.
