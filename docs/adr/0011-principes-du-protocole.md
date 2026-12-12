# ADR-0011 : Principes du protocole temps réel

- **Statut** : Accepté
- **Date** : 2026-12-12

## Contexte

Le client et le serveur échangent en continu par WebSocket : saisie en cours, essais, progression des autres joueurs du salon. Le [prototype](../prototype-discord.md) a montré des latences de l'ordre de 30 ms, des coupures silencieuses fréquentes sur mobile, et des reconnexions qui doivent reprendre la partie sans perte. Les déploiements font aussi coexister brièvement des clients et des serveurs de versions différentes ([ADR-0007](0007-client-dans-un-conteneur-distinct.md)).

## Options envisagées

1. **Format des messages** : JSON, ou un format binaire (MessagePack, Protobuf).
2. **Progression des autres joueurs** : des différences successives, ou une vue complète du salon à chaque envoi.
3. **Essais renvoyés après une coupure** : traitement naïf (risque de compter un essai deux fois), ou identifiant d'essai permettant de reconnaître un doublon.
4. **Compatibilité entre versions** : compatibilité ascendante sur plusieurs versions, ou une seule version acceptée, avec rechargement du client.

## Décision

1. **JSON**, chaque message portant un champ `type` et étant validé par un schéma Zod de `packages/protocol`. Lisible dans les outils de développement et les logs, et largement suffisant pour les volumes en jeu. Le passage à un format binaire ne sera envisagé que si les tests de charge le justifient.
2. **Vue complète du salon, filtrée pour chaque destinataire**, envoyée au plus toutes les 200 ms et uniquement si elle a changé. Une vue complète se suffit à elle-même : un message perdu ne désynchronise rien, et la reprise après reconnexion est automatique. Avec au plus 20 joueurs connectés, elle pèse quelques kilo-octets.
3. **Essais idempotents** : chaque essai porte un identifiant généré par le client. Un identifiant déjà traité reçoit le même résultat, sans rien décompter.
4. **Une seule version acceptée** : le client annonce sa version, le serveur ferme la connexion avec un code dédié en cas d'incompatibilité, et le client se recharge.

Convention : les identifiants du code (types de messages, champs, codes d'erreur) sont en anglais. La documentation et l'interface restent en français.

## Conséquences

- Le détail des messages, des erreurs, des codes de fermeture et des limites est spécifié dans [`docs/protocole.md`](../protocole.md), qui fait référence.
- Les règles de visibilité sont appliquées en construisant chaque message pour chaque destinataire : aucun message n'est diffusé tel quel à plusieurs joueurs.
- Le serveur doit conserver les identifiants des essais acceptés, avec la grille.
- Le client conserve les essais envoyés sans réponse, et les renvoie après chaque reconnexion.
- Une modification incompatible du protocole provoque le rechargement des clients pendant un déploiement. C'est acceptable pour un jeu au tour par tour, puisque la partie est intégralement sauvegardée.
