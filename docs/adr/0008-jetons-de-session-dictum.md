# ADR-0008 : Authentifier les connexions par un jeton de session émis par Dictum

- **Statut** : Accepté
- **Date** : 2026-12-12

## Contexte

Le joueur s'authentifie au lancement de l'Activité par OAuth2 : le client obtient un code, que le serveur échange contre un jeton d'accès Discord. Le [prototype](../prototype-discord.md) a montré que chaque connexion WebSocket doit s'authentifier, reconnexions comprises, et que les reconnexions sont fréquentes sur mobile (l'Activité se fige en arrière-plan, puis reprend).

## Options envisagées

1. **Le client présente son jeton Discord à chaque connexion**, et le serveur le vérifie auprès de l'API de Discord. Chaque reconnexion dépend alors de Discord : latence supplémentaire, limites de débit de son API, et impossibilité de se reconnecter si elle est indisponible.
2. **Dictum émet son propre jeton de session.** Lors de l'échange OAuth2, le serveur vérifie l'identité du joueur auprès de Discord, puis délivre un jeton de session. Le client présente ce jeton à chaque connexion, et le serveur le vérifie seul.

## Décision

Option 2. L'API de Discord n'est sollicitée qu'une fois par lancement. Les reconnexions restent rapides et ne dépendent que de Dictum.

## Conséquences

- La route `POST /api/token` renvoie au client le jeton d'accès Discord (nécessaire à `authenticate` dans le SDK) et un jeton de session Dictum.
- Toute connexion WebSocket commence par la présentation du jeton de session. Le serveur ignore tout autre message tant que la connexion n'est pas authentifiée.
- Le jeton de session a une durée de validité limitée. Un jeton expiré impose une nouvelle authentification OAuth2.
- Le format du jeton (aléatoire et enregistré en base, ou signé et vérifiable sans base) sera tranché avec le protocole, à la sous-étape 2.4.
- Le jeton d'accès Discord n'est pas conservé par le serveur au-delà de la vérification d'identité, puisque Dictum n'en a plus besoin ensuite.
