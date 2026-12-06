# Dictum — Règles du jeu

Cahier des charges : jouabilité · Dec 4, 2026 · @landron

## Objet du document

Ce document fixe les règles du jeu : ce qu'un joueur peut faire, ce qu'il voit des autres joueurs, et comment se passent les changements de jour. Il sert de référence pour la suite du projet.

Dictum est une **Activité Discord**, c'est-à-dire une application qui se lance directement dans un salon Discord, pendant un appel ou depuis une conversation. Le jeu est un jeu de mots quotidien en français : chaque jour, tous les joueurs cherchent le même mot secret en un nombre limité d'essais, en voyant la progression de leurs amis du même salon en temps réel. La mécanique s'inspire des jeux de devinette de mots popularisés ces dernières années. Son nom vient du latin dictum, « ce qui est dit, la parole ».

Ce document ne traite que des règles. L'interface, le graphisme, l'architecture technique et l'hébergement font l'objet de documents séparés.

## Glossaire

| Terme           | Définition                                                                                                                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Joueur          | Un utilisateur Discord, identifié par son compte. Toutes les données de jeu sont rattachées à ce compte.                                                                                                                                  |
| Salon           | Le salon Discord depuis lequel l'Activité est lancée : salon vocal ou textuel d'un serveur, message privé ou groupe privé. C'est l'unité de regroupement des joueurs (le « lobby »).                                                      |
| Instance        | Une session de l'Activité ouverte dans un salon. Elle prend fin quand tous les joueurs du salon l'ont quittée, et un nouveau lancement crée une nouvelle instance. Les règles ne s'appuient jamais sur l'instance, toujours sur le salon. |
| Jour de jeu     | Période de minuit à minuit, heure de Paris (Europe/Paris).                                                                                                                                                                                |
| Mot du jour     | Le mot secret à trouver, identique pour tous les joueurs pendant un jour de jeu.                                                                                                                                                          |
| Grille          | L'ensemble des essais d'un joueur pour un mot du jour donné.                                                                                                                                                                              |
| Essai           | Une proposition de mot validée par le joueur et acceptée par le jeu.                                                                                                                                                                      |
| Saisie en cours | Les lettres tapées par un joueur sur la ligne active, avant validation.                                                                                                                                                                   |
| Partie terminée | Le joueur a trouvé le mot (succès) ou a épuisé ses 6 essais (échec).                                                                                                                                                                      |
| Session         | Période pendant laquelle un joueur garde l'Activité ouverte, coupures de moins de 20 secondes comprises.                                                                                                                                  |
| Spectateur      | Joueur qui observe la grille d'un autre joueur.                                                                                                                                                                                           |

## Principe général

Chaque jour, un seul mot français de 5 à 10 lettres est à deviner, le même pour tous les joueurs, quel que soit le salon. Chaque joueur dispose de 6 essais. Après chaque essai, les lettres sont colorées pour indiquer si elles sont bien placées, mal placées ou absentes du mot.

Le jeu est individuel, mais se vit à plusieurs :

- chaque joueur voit en temps réel la progression des autres joueurs de son salon (couleurs et nombre de lettres tapées, jamais les lettres elles-mêmes) ;
- une fois sa partie terminée, un joueur peut observer la grille des autres avec les lettres visibles ;
- un classement propre au salon, remis à zéro chaque jour, compare les performances.

Un joueur ne joue qu'une seule grille par jour, quel que soit le nombre de salons où il ouvre l'Activité.

## Le mot du jour

Un mot du jour unique est tiré pour chaque jour de jeu et vaut pour tous les joueurs, sur tous les salons. Il change à minuit, heure de Paris.

### Longueur

- Le mot fait entre 5 et 10 lettres. La longueur varie d'un jour à l'autre.
- Cette fourchette est un paramètre : elle pourra être réduite si les mots de 10 lettres posent problème.

### Deux listes de mots distinctes

Le jeu s'appuie sur deux listes :

| Liste          | Rôle                                         | Contenu                                                                                                        |
| -------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Mots acceptés  | Ce que le joueur a le droit de proposer      | Tous les mots d'un dictionnaire français, y compris les pluriels et les formes conjuguées, insultes comprises. |
| Mots à deviner | Ce que le jeu peut choisir comme mot du jour | Les mots acceptés, moins une liste noire de mots injurieux ou sensibles.                                       |

La liste noire ne s'applique que dans un sens : le jeu ne choisit jamais un mot de la liste noire comme mot du jour, mais un joueur peut toujours le proposer.

Pour l'instant, les mots à deviner peuvent être n'importe quel mot du dictionnaire hors liste noire, y compris des formes rares. Une restriction aux mots courants est envisagée plus tard.

### Mots exclus

Les mots composés sont exclus des deux listes : tout mot contenant un trait d'union, une apostrophe ou une espace.

### Accents et lettres spéciales

Les mots sont comparés sans accents ni lettres spéciales, selon ces équivalences :

| Dans le mot                           | Devient               | Effet sur la longueur |
| ------------------------------------- | --------------------- | --------------------- |
| É, È, Ê, Ë, À, Â, Î, Ï, Ô, Û, Ù, Ü, Ÿ | La lettre sans accent | Aucun                 |
| Ç                                     | C                     | Aucun                 |
| Œ                                     | O puis E              | Compte pour 2 lettres |
| Æ                                     | A puis E              | Compte pour 2 lettres |

Ainsi, « œufs » se joue en 5 lettres (OEUFS). Les mots contenant Ç et Œ font bien partie du jeu.

Le joueur saisit uniquement des lettres simples, sans accent. À la fin de la partie, le mot réponse est affiché avec son orthographe réelle (par exemple « œufs »).

## La grille et les essais

Chaque joueur a une seule grille par jour de jeu, rattachée à son compte Discord et non au salon. S'il ouvre l'Activité dans plusieurs salons ou serveurs le même jour, il retrouve partout la même grille : on ne peut pas recommencer ailleurs en connaissant déjà la réponse.

### Essais

- Le joueur dispose de **6 essais**, quelle que soit la longueur du mot.
- La première lettre du mot n'est pas donnée.
- Un essai doit avoir exactement la longueur du mot du jour.
- Un mot absent de la liste des mots acceptés est refusé et **ne consomme pas d'essai**.
- Le nombre de propositions et de saisies qu'un joueur peut envoyer dans un court laps de temps est limité, pour éviter les abus.

### Sauvegarde de la progression

Chaque essai validé est conservé. Un joueur qui quitte l'Activité puis la rouvre le même jour de jeu retrouve sa grille là où il l'avait laissée. La saisie en cours, non validée, n'est pas conservée.

### Fin de partie

La partie se termine dans deux cas :

1. **Succès** : le joueur propose le mot du jour.
2. **Échec** : le joueur a utilisé ses 6 essais sans trouver.

Dans les deux cas, la suite est identique : le joueur voit le mot réponse et le classement du salon, et il peut observer les grilles des autres joueurs avec les lettres visibles (voir « Mode spectateur »).

## Règle de coloration

Après chaque essai, chaque lettre reçoit une couleur :

| Couleur | Signification                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------- |
| Vert    | La lettre est dans le mot, à cette position.                                                       |
| Jaune   | La lettre est dans le mot, mais à une autre position.                                              |
| Gris    | La lettre n'est pas dans le mot, ou toutes ses occurrences sont déjà signalées par d'autres cases. |

### Lettres en double

Quand une lettre apparaît plusieurs fois, le nombre de cases vertes et jaunes pour cette lettre ne dépasse jamais son nombre d'occurrences dans le mot. Le calcul se fait en trois étapes :

1. Les lettres bien placées sont colorées en vert.
2. Pour chaque lettre, on compte les occurrences du mot qui n'ont pas été trouvées en vert.
3. On parcourt les lettres restantes de gauche à droite : une lettre est colorée en jaune tant qu'il reste des occurrences non signalées de cette lettre, et en gris ensuite.

### Exemple

Le joueur propose CREEE (« créée ») pour le mot SERBE.

| Position        | 1    | 2     | 3     | 4    | 5    |
| --------------- | ---- | ----- | ----- | ---- | ---- |
| Lettre proposée | C    | R     | E     | E    | E    |
| Couleur         | Gris | Jaune | Jaune | Gris | Vert |

Le E en position 5 est bien placé : il est vert. SERBE contient deux E, il en reste donc un à signaler. Le premier E restant (position 3) est jaune, le suivant (position 4) est gris. Le R est dans le mot mais pas à la position 2 : il est jaune. Le C est absent : il est gris.

## Changement de jour et sessions

Un joueur reste sur le mot du jour de jeu où il a ouvert l'Activité tant qu'il ne la ferme pas, même si minuit passe. Le nouveau mot ne s'applique qu'au lancement suivant.

### Règles

1. **Passage de minuit pendant une session** : le joueur garde sa grille et son mot. Il peut terminer sa partie normalement.
2. **Relance de l'Activité** : à chaque nouveau lancement, le joueur arrive sur le mot du jour de jeu en cours, qu'il ait terminé ou non sa grille précédente.
3. **Grille abandonnée** : une grille non terminée au moment de la relance ne peut plus être reprise. Elle reste « non terminée » dans le classement de son jour de jeu.
4. **Coupure de connexion** : une reconnexion dans les **20 secondes** est considérée comme la suite de la même session (perte de réseau, rechargement de Discord, application mise en arrière-plan sur mobile). Au-delà de 20 secondes, la reconnexion compte comme un nouveau lancement. Un joueur qui relance volontairement l'Activité en moins de 20 secondes reste donc sur la même grille.
5. **Deuxième minuit** : si une session ouverte un jour J atteint le minuit qui fait passer au jour J+2, le joueur subit une reconnexion forcée et arrive sur le mot du jour J+2.

### Exemple

Alice ouvre l'Activité le jour 1 à 23h50 et fait trois essais.

- À 0h05 (jour 2), elle est toujours dans l'Activité : elle continue sa grille du jour 1 et la termine à 0h10.
- Elle ferme l'Activité puis la rouvre à 0h30 : elle arrive sur le mot du jour 2.
- Si elle avait fermé l'Activité à 0h05 sans terminer, sa grille du jour 1 serait restée non terminée, et elle serait arrivée sur le mot du jour 2 en la rouvrant.
- Si elle avait laissé l'Activité ouverte sans interruption jusqu'au minuit suivant (début du jour 3), elle aurait été reconnectée automatiquement sur le mot du jour 3.

Le classement suit la même logique : voir « Classement du salon ».

## Salon et progression en direct

Le salon est l'unité de regroupement des joueurs : on voit la progression et le classement des joueurs du même salon, et seulement d'eux.

### Appartenance à un salon

- Un joueur appartient au salon d'un jour de jeu dès qu'il y ouvre l'Activité ce jour-là, même s'il a joué sa grille dans un autre salon.
- L'appartenance est liée au salon et au jour, pas à l'instance : elle est conservée si tout le monde quitte le salon puis le rouvre.
- Un joueur peut appartenir à plusieurs salons le même jour. Sa grille unique figure alors dans chacun d'eux.

### Capacité

- Au maximum **20 joueurs** peuvent être connectés simultanément à l'Activité dans un même salon.
- Au-delà, un joueur qui tente de rejoindre est refusé avec le message « salon complet ».
- En dessous de cette limite, tous les joueurs connectés jouent avec les mêmes droits : leur progression est diffusée et ils peuvent être observés.

Le nombre de grilles affichées en même temps à l'écran est une question d'interface, traitée séparément.

### Progression visible des autres joueurs

Pendant qu'il joue, un joueur voit en temps réel, pour chaque autre joueur connecté du salon :

- les couleurs de ses essais validés, sans les lettres ;
- le nombre de lettres tapées sur sa ligne en cours, sans les lettres.

Il ne voit que les joueurs qui jouent **le même mot du jour** que lui. Juste après minuit, un salon peut mêler des joueurs encore sur le mot de la veille et des joueurs sur le nouveau mot : chacun ne voit que ceux du même mot, ce qui évite de dévoiler un mot à quelqu'un qui ne l'a pas encore joué.

## Mode spectateur

Un joueur dont la partie est terminée, par un succès ou par un échec, peut observer la grille d'un autre joueur **avec les lettres visibles**.

- **Qui peut être observé** : tout joueur qui figure dans le classement du salon pour le même mot du jour, qu'il ait terminé ou non, qu'il soit connecté ou non, et même s'il a joué sa grille dans un autre salon.
- **Limites** : on n'observe que des joueurs du même salon, et uniquement ceux qui jouent le même mot du jour.
- **En temps réel** : si le joueur observé est en train de jouer, le spectateur suit sa progression en direct, saisie en cours comprise.
- **Déconnexion du joueur observé** : le spectateur passe automatiquement sur la grille du joueur suivant, ou revient sur sa propre grille s'il n'y a personne d'autre.

Un joueur qui n'a pas terminé sa partie peut lui aussi consulter les grilles des autres, mais seulement avec les couleurs et le nombre de lettres tapées, jamais les lettres.

## Classement du salon

Chaque salon a un classement par jour de jeu, remis à zéro à minuit, heure de Paris. Il regroupe tous les joueurs qui appartiennent à ce salon ce jour-là (voir « Salon et progression en direct »).

### Ordre du classement

1. **Les joueurs qui ont trouvé le mot**, classés par nombre d'essais croissant, puis par temps croissant en cas d'égalité.
2. **Les joueurs en échec**, après tous ceux qui ont trouvé.
3. **Les joueurs dont la partie n'est pas terminée**, affichés à la suite sans rang. C'est aussi le cas des grilles abandonnées.

### Temps

Le temps d'un joueur est mesuré par le jeu, du premier essai validé jusqu'au dernier. Le temps passé en dehors de l'Activité entre deux essais est compté.

### Longueur affichée

Le classement montre les **10 premiers** joueurs, plus la position du joueur qui le consulte s'il n'en fait pas partie.

### Accès et mot réponse

- Le classement est consultable à tout moment, même avant d'avoir terminé sa partie. Il ne révèle rien de plus que la progression déjà visible des autres.
- Le mot réponse n'y figure que pour les joueurs dont la partie est terminée.
- À la fin d'une partie, succès ou échec, le joueur voit le classement avec le mot réponse.

### Classement et passage de minuit

Le classement suit le jour de jeu de la session :

- un joueur resté dans l'Activité après minuit continue de voir, mis à jour, le classement du jour où il a ouvert l'Activité. Deux joueurs qui dépassent minuit ensemble peuvent donc comparer leurs résultats une fois leur grille terminée ;
- après une relance, le joueur voit le classement du jour de jeu en cours.

## Récapitulatif de la visibilité

Ce qu'un joueur voit dépend de l'état de sa propre partie. Sauf dans les deux dernières lignes, « les autres » désigne les joueurs du même salon et du même mot du jour.

| Information                                   | Partie en cours | Partie terminée (succès ou échec) |
| --------------------------------------------- | --------------- | --------------------------------- |
| Ses propres lettres et couleurs               | Oui             | Oui                               |
| Couleurs des essais des autres                | Oui             | Oui                               |
| Nombre de lettres tapées par les autres       | Oui             | Oui                               |
| Lettres des essais et de la saisie des autres | Non             | Oui                               |
| Classement du salon                           | Oui             | Oui                               |
| Mot réponse                                   | Non             | Oui                               |
| Grilles des joueurs sur un autre mot du jour  | Non             | Non                               |
| Grilles des joueurs d'un autre salon          | Non             | Non                               |

## Paramètres ajustables

Ces valeurs ont été fixées pour le lancement et pourront être modifiées sans changer les règles.

| Paramètre                    | Valeur                           | Remarque                                                                            |
| ---------------------------- | -------------------------------- | ----------------------------------------------------------------------------------- |
| Longueur du mot du jour      | 5 à 10 lettres                   | Pourra être réduite si 10 lettres est trop long.                                    |
| Nombre d'essais              | 6                                | Identique pour toutes les longueurs.                                                |
| Fuseau du changement de jour | Europe/Paris, minuit             |                                                                                     |
| Délai de reconnexion         | 20 secondes                      | En dessous, la session continue.                                                    |
| Joueurs connectés par salon  | 20 au maximum                    | Au-delà : « salon complet ».                                                        |
| Taille du classement affiché | 10 premiers + sa propre position |                                                                                     |
| Limitation des envois        | À définir                        | Nombre maximal de propositions et de saisies par joueur sur un court laps de temps. |

## Priorités et évolutions prévues

### Priorités de développement

Le cœur du jeu passe en premier : mot du jour, grille, essais, coloration, sauvegarde de la progression, changement de jour, progression en direct et mode spectateur. Le classement du salon n'est pas indispensable à l'expérience de jeu et pourra être développé dans un second temps, selon les règles de ce document.

### Évolutions envisagées

- **Statistiques et séries** sur plusieurs jours (parties jouées, taux de réussite, jours consécutifs).
- **Restriction des mots à deviner** aux mots courants, pour éviter les formes trop rares.
- **Ajustement des paramètres** après les premiers retours, notamment la longueur maximale des mots.

### Hors du périmètre de ce document

- L'interface et le graphisme, y compris le nombre de grilles affichées simultanément et la façon d'accéder à la grille d'un joueur.
- L'architecture technique, l'hébergement et le déploiement.
- Le choix précis du dictionnaire et de la liste noire.
