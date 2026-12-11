# Prototype Discord — conclusions

Dernière mise à jour : 11 décembre 2026 · Issue #10 · Code : branche `spike/10-prototype-discord` (non fusionnée)

## Résumé

Le prototype confirme que l'architecture envisagée est viable sur Discord. Les points qui pèsent sur la conception :

1. **Les WebSockets passent par le proxy de Discord** sur les trois plateformes testées : application pour ordinateur, navigateur et téléphone.
2. **La latence n'est pas un sujet** : aller-retour médian de 27 à 32 ms, 95e centile de 31 à 95 ms, tunnel de développement compris.
3. **Le SDK fournit le salon et le serveur** dès le démarrage, et l'identité du joueur après authentification. La clé « salon + jour » du classement est directement disponible.
4. **Quitter l'Activité ferme la connexion proprement et immédiatement** (code 1001), sur toutes les plateformes.
5. **Sur téléphone, une Activité en arrière-plan continue de fonctionner environ 60 secondes**, puis s'arrête sans fermer la connexion. Seul un ping côté serveur permet de détecter cette coupure silencieuse.
6. **La liste des participants de Discord ne reflète pas l'état de la connexion** : un joueur dont la connexion est morte reste participant aux yeux de Discord. Le serveur doit suivre lui-même la connexion de chaque joueur.
7. **Chaque connexion WebSocket doit s'authentifier**, reconnexions comprises.
8. **L'adresse IP des joueurs n'est pas visible** par le serveur : toute limitation de débit doit s'appuyer sur l'identité Discord.
9. **Le lancement en message privé n'a pas pu être testé** : c'est le principal risque qui reste ouvert.

## Protocole

| Élément                | Valeur                                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Date                   | 11 décembre 2026, de 21 h 50 à 22 h 15 (heure de Paris)                                                                             |
| Participants           | Deux joueurs : A (développeur) et B                                                                                                 |
| Application            | « Dictum (dev) », installée sur un serveur Discord de test                                                                          |
| Chaîne réseau          | Client Discord → proxy `<client_id>.discordsays.com/.proxy/…` → tunnel cloudflared → Vite (port 5173) → serveur Node.js (port 3001) |
| Mesure de latence      | Un ping applicatif par seconde, aller-retour mesuré par le client sur les 100 derniers échantillons                                 |
| Détection des coupures | Ping de protocole WebSocket envoyé par le serveur toutes les 5 secondes ; connexion fermée après deux pings sans réponse            |
| Données                | 875 événements, 8 connexions. Les logs bruts contiennent des identifiants Discord et sont conservés hors du dépôt                   |

### Déroulé et connexions

| N°  | Joueur | Plateforme                          | Ouverture | Durée      | Fin                                                                 |
| --- | ------ | ----------------------------------- | --------- | ---------- | ------------------------------------------------------------------- |
| 1   | A      | Application pour ordinateur         | 21:58:23  | 2 min 36 s | Activité quittée (1001), passage au navigateur                      |
| 2   | B      | Application pour ordinateur         | 21:58:33  | 5 min 31 s | Activité quittée (1001), passage au téléphone                       |
| 3   | A      | Navigateur                          | 22:02:28  | 8 min 54 s | Activité quittée (1001) pour le test en message privé               |
| 4   | B      | Téléphone                           | 22:04:28  | 1 min 59 s | Coupure silencieuse en arrière-plan, détectée par le serveur (1006) |
| 5   | B      | Téléphone (reprise de la page n° 4) | 22:08:47  | 45 s       | Coupure silencieuse, détectée par le serveur (1006)                 |
| 6   | B      | Téléphone (nouveau lancement)       | 22:09:58  | 1 min 8 s  | Activité quittée (1001)                                             |
| 7   | A      | Application pour ordinateur         | 22:13:08  | —          | Fin de session (arrêt du serveur)                                   |
| 8   | B      | Application pour ordinateur         | 22:13:52  | 13 s       | Activité quittée (1001)                                             |

Entre 22:11 et 22:13, le lancement de l'Activité dans un appel en message privé a été tenté sans succès.

## Résultats par question

### Q1 — Les WebSockets passent-elles par le proxy de Discord ?

**Oui, sur les trois plateformes.** Les 8 connexions ont utilisé l'adresse `wss://<client_id>.discordsays.com/.proxy/ws`, que Discord redirige vers la cible de l'URL Mapping en retirant le préfixe `/.proxy`. Établissement de la connexion : 210 à 400 ms.

### Q2 — Quelle latence ajoute le proxy ?

| Plateforme                     | Connexions | Médiane    | 95e centile | Maximum observé |
| ------------------------------ | ---------- | ---------- | ----------- | --------------- |
| Application pour ordinateur    | 1, 2, 7    | 27 à 29 ms | 31 à 32 ms  | 70 ms           |
| Navigateur                     | 3          | 28 ms      | 31 à 56 ms  | 68 ms           |
| Téléphone (réseau non précisé) | 4, 5, 6    | 29 à 32 ms | 37 à 95 ms  | 179 ms          |

Ces valeurs incluent le tunnel de développement : la production fera au moins aussi bien. Le téléphone présente des pics ponctuels (jusqu'à 179 ms) mais une médiane identique aux autres plateformes. Une diffusion regroupée toutes les 150 à 250 ms, comme prévu, est largement compatible avec ces latences.

### Q3 — Quelles informations le SDK fournit-il ?

Dans un salon vocal de serveur, dès `sdk.ready()` (environ 0,2 s après le chargement) :

| Information  | Exemple de forme                                       | Remarque                                                 |
| ------------ | ------------------------------------------------------ | -------------------------------------------------------- |
| `instanceId` | `i-<id de lancement>-gc-<id du serveur>-<id du salon>` | Identique pour tous les participants d'une même instance |
| `channelId`  | identifiant numérique (snowflake)                      | Le salon : clé du classement                             |
| `guildId`    | identifiant numérique (snowflake)                      | Le serveur Discord                                       |
| `platform`   | `desktop`, `mobile`                                    | Permet d'adapter l'interface                             |

Après l'échange OAuth2 et `authenticate`, l'identifiant et le nom d'utilisateur du joueur sont connus.

**Durée de l'authentification** (du chargement à l'obtention du jeton) : 5 à 6,6 s au premier lancement d'un joueur, puis 2,2 à 3,8 s. L'interface doit afficher un état de chargement pendant ce temps.

**Contextes non testés** : le lancement en message privé ou en groupe privé a échoué (voir « Risques ouverts »). La valeur de `guildId` hors d'un serveur reste donc inconnue.

### Q4 — Que devient la connexion en arrière-plan ou lors d'une coupure ?

Trois comportements distincts :

| Situation                                | Plateforme               | Observation                                                                                                                                                                                                                                                                        |
| ---------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Le joueur quitte l'Activité              | Toutes                   | Événement `visibilitychange: hidden`, puis **fermeture propre (code 1001) immédiate**. Les autres joueurs reçoivent la mise à jour des participants 0,1 à 0,3 s plus tard                                                                                                          |
| Discord réduit ou onglet en arrière-plan | Ordinateur et navigateur | **La connexion reste vivante.** Onglet de navigateur en arrière-plan pendant 3 min 36 s sans coupure, avec un ping par seconde maintenu                                                                                                                                            |
| Discord en arrière-plan                  | Téléphone                | Retour au premier plan après 8 s : aucune coupure. En arrière-plan prolongé : **le jeu continue de fonctionner environ 60 s** (pings réguliers), puis s'arrête net, **sans fermer la connexion**. Le serveur l'a détectée 12 s plus tard grâce à son ping de protocole (code 1006) |

Après une suspension sur téléphone, la page a repris au retour au premier plan, environ 2 min 20 plus tard, et s'est reconnectée seule (connexion n° 5). Cette reconnexion s'est faite **sans authentification**, parce que le prototype ne s'authentifie qu'une fois par chargement de page.

Le scénario de coupure réseau volontaire (mode avion) n'a pas été mené séparément. La suspension mobile en est un équivalent du point de vue du serveur : connexion silencieuse, sans fermeture.

### Q5 — Comment le SDK signale-t-il les arrivées et départs ?

- `getInstanceConnectedParticipants()` donne la liste initiale ; l'événement `ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE` donne ensuite la liste complète à chaque changement.
- **Délai** : moins de 0,5 s entre l'action d'un joueur et la notification des autres.
- **Doublons** : au démarrage, l'événement arrive systématiquement deux fois avec la même liste.
- **La liste concerne les participants de l'Activité**, pas les membres du salon vocal : quitter l'Activité retire le joueur de la liste, même s'il reste dans le vocal.
- **La liste ne reflète pas la connexion** : après la coupure silencieuse du téléphone (22:06:27), le joueur B est resté dans la liste des participants jusqu'à ce qu'il quitte réellement l'Activité (22:09:47), soit plus de 3 minutes avec une connexion morte.

## Observations complémentaires

- **Adresse IP des joueurs** : l'en-tête `X-Forwarded-For` reçu par le serveur contient toujours la même adresse, celle de l'infrastructure intermédiaire. L'adresse réelle des joueurs n'est pas visible.
- **Événements de visibilité au chargement** : chaque lancement produit une paire `hidden` puis `visible` immédiate, due à l'intégration de l'Activité par Discord. Elle doit être ignorée.
- **Rechargement à chaud de Vite** : il ne traverse pas le proxy. Il a été désactivé, ce qui impose un rechargement manuel en développement.
- **Adresse du tunnel** : elle change à chaque lancement de cloudflared, ce qui oblige à mettre à jour l'URL Mapping. Un tunnel nommé (adresse fixe) simplifierait le développement aux étapes suivantes.

## Conséquences pour la conception

Ces points alimentent directement le protocole (sous-étape 2.4) et le modèle de données (sous-étape 2.5).

1. **Authentification à chaque connexion.** Toute (re)connexion WebSocket présente un jeton dans son premier message, avant tout autre échange. Le serveur refuse les messages d'une connexion non authentifiée.
2. **Le serveur suit lui-même la présence.** Il s'appuie sur l'état de ses connexions, avec un ping de protocole, pas sur la liste des participants de Discord. Celle-ci peut servir d'information secondaire, mais jamais de vérité.
3. **Détection des coupures silencieuses.** Le ping de protocole est indispensable. Son intervalle fixe le délai de détection : avec 5 s et deux pings manqués, une coupure est détectée en 5 à 10 s.
4. **Délai de grâce.** Les 20 secondes des règles du jeu se comptent à partir de la fin de la dernière connexion connue. Sur mobile, une suspension se traduit par environ 60 s de fonctionnement, puis 5 à 10 s de détection : un joueur qui revient après plus d'une minute en arrière-plan aura probablement dépassé le délai et sera traité comme un nouveau lancement. Ce comportement est conforme aux règles, mais à garder en tête.
5. **Reconnexion automatique côté client**, avec authentification et reprise de l'état (grille, essais, progression des autres joueurs) à chaque reconnexion.
6. **Clé du salon : `channelId`.** Le modèle de données ne doit pas supposer la présence d'un `guildId`, tant que le comportement en message privé n'est pas confirmé.
7. **Limitation de débit par identité Discord**, et non par adresse IP.
8. **Dédoublonnage des événements de participants**, et filtre de la paire de visibilité au chargement.
9. **État de chargement** pendant l'authentification (2 à 7 s).

## Risques ouverts

| Risque                                                                                                                                                     | Impact                                                                                                | Action                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Lancement en message privé ou en groupe privé impossible lors du test, cause non établie (installation utilisateur, statut de l'application non vérifiée…) | Les règles prévoient le jeu en message privé. Si ce n'est pas possible, Dictum se limite aux serveurs | À réessayer à l'étape 5 ; à défaut, après la vérification de l'application (étape 15). Le modèle de données reste compatible avec les deux cas |
| Comportement réseau mobile mesuré sur un seul téléphone, sans distinction Wi-Fi / données mobiles                                                          | Les durées de suspension peuvent varier selon le système et l'appareil                                | À confirmer lors des tests avec d'autres joueurs (étape 10)                                                                                    |
| Latences mesurées avec le tunnel de développement et un serveur local                                                                                      | Les valeurs de production seront différentes (probablement meilleures)                                | Mesure de référence aux tests de charge (étape 13)                                                                                             |

## Limites du prototype

Ces défauts n'invalident pas les conclusions, mais expliquent certaines lacunes des données :

- les informations de démarrage du SDK (dont la plateforme) étaient produites avant l'ouverture de la WebSocket et n'ont pas été transmises au serveur : les plateformes ont été attribuées à partir du déroulé décrit par les testeurs ;
- une fois les 100 échantillons de latence atteints, les statistiques étaient envoyées chaque seconde au lieu de toutes les 20 secondes ;
- l'authentification n'avait lieu qu'au chargement de la page, d'où une reconnexion sans identité après la suspension mobile.
