# Modèle de données

Dernière mise à jour : 18 décembre 2026

Ce document spécifie les données durables de Dictum, stockées dans PostgreSQL. Il découle des [Règles du jeu](regles-du-jeu.md), de l'[architecture](architecture.md) et du [protocole](protocole.md). L'accès à la base passe par Drizzle ORM ([ADR-0012](adr/0012-drizzle-orm.md)) : le schéma Drizzle, écrit à l'étape 6, doit reproduire exactement le schéma SQL de référence ci-dessous.

Le schéma, la transaction d'enregistrement d'un essai et la requête de classement ont été testés sur PostgreSQL : création, contraintes, idempotence et suppression en cascade.

## Vue d'ensemble

```mermaid
erDiagram
    players ||--o{ sessions : "ouvre"
    players ||--o{ grids : "joue"
    players ||--o{ channel_memberships : "apparaît dans"
    daily_words ||--o{ grids : "est le mot de"
    daily_words ||--o{ channel_memberships : "jour de"
    grids ||--o{ guesses : "contient"

    players {
        text id PK "identifiant Discord"
        text display_name
        text avatar_hash
    }
    sessions {
        uuid id PK
        bytea token_hash UK "empreinte SHA-256"
        text player_id FK
        text instance_id
        text channel_id "vérifié auprès de Discord"
        text guild_id "absent hors serveur"
        date game_day "jour attribué"
        timestamptz last_disconnected_at
        timestamptz expires_at
        timestamptz revoked_at
    }
    daily_words {
        date game_day PK
        text word "forme normalisée"
        text display_word "orthographe réelle"
    }
    grids {
        uuid id PK
        text player_id FK
        date game_day FK
        text status "playing, won, lost"
        timestamptz first_guess_at
        timestamptz finished_at
    }
    guesses {
        uuid grid_id PK
        smallint position PK "1 à 6"
        uuid guess_id UK "idempotence"
        text word
    }
    channel_memberships {
        text channel_id PK
        date game_day PK
        text player_id PK
        text guild_id
        timestamptz joined_at
    }
```

| Table                 | Contenu                                                          | Correspond dans les règles à                |
| --------------------- | ---------------------------------------------------------------- | ------------------------------------------- |
| `players`             | Identifiant Discord, nom affiché, avatar                         | Le joueur                                   |
| `sessions`            | Une ligne par lancement de l'Activité                            | La session, et le jour de jeu attribué      |
| `daily_words`         | Le mot de chaque jour de jeu                                     | Le mot du jour                              |
| `grids`               | Une ligne par joueur et par jour, créée au premier essai accepté | La grille                                   |
| `guesses`             | Les essais acceptés d'une grille                                 | Les essais                                  |
| `channel_memberships` | Les joueurs ayant ouvert l'Activité dans un salon un jour donné  | L'appartenance au salon, base du classement |

## Principes

- **Les règles critiques sont garanties par la base, pas seulement par le code.** Une seule grille par joueur et par jour, au plus 6 essais, des essais idempotents, des statuts cohérents : un bug applicatif ne peut pas les enfreindre.
- **Les données dérivées ne sont pas stockées.** Les couleurs d'un essai se recalculent à partir du mot proposé et du mot du jour, par une fonction pure de `packages/game`. Le classement est une requête. Une seule source de vérité : aucune incohérence possible entre une valeur stockée et les règles.
- **Les identifiants Discord sont stockés en texte.** Ils dépassent la limite des entiers exacts en JavaScript (2⁵³) et seraient corrompus silencieusement s'ils étaient manipulés comme des nombres. Une contrainte vérifie qu'ils ne contiennent que des chiffres.
- **Les instants sont en UTC** (`timestamptz`). Seul le jour de jeu est une date, calculée à l'heure de Paris par le moteur de jeu.
- **Les valeurs fermées sont des textes contraints** (`CHECK`), plutôt que des types énumérés PostgreSQL, plus difficiles à faire évoluer par migration.
- **Minimisation des données** : seuls l'identifiant, le nom affiché et l'avatar du joueur sont conservés. Le jeton d'accès Discord ne l'est jamais, et le jeton de session ne l'est que sous forme d'empreinte.

## Schéma SQL de référence

```sql
-- Joueurs : uniquement les données nécessaires au jeu (minimisation RGPD)
CREATE TABLE players (
  id            text PRIMARY KEY CHECK (id ~ '^[0-9]{1,20}$'),
  display_name  text NOT NULL,
  avatar_hash   text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Sessions : une par lancement de l'Activité (ADR-0010)
CREATE TABLE sessions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash            bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  player_id             text NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  instance_id           text NOT NULL,
  channel_id            text NOT NULL CHECK (channel_id ~ '^[0-9]{1,20}$'),
  guild_id              text CHECK (guild_id ~ '^[0-9]{1,20}$'),
  game_day              date,
  last_disconnected_at  timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  expires_at            timestamptz NOT NULL,
  revoked_at            timestamptz,
  CHECK (expires_at > created_at)
);
CREATE INDEX sessions_player_id_idx ON sessions (player_id);
CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);

-- Mots du jour : un par jour de jeu (mode de remplissage décidé à l'étape 4)
CREATE TABLE daily_words (
  game_day      date PRIMARY KEY,
  word          text NOT NULL CHECK (word ~ '^[A-Z]{5,10}$'),
  display_word  text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Grilles : une par joueur et par jour, créée au premier essai accepté
CREATE TABLE grids (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id       text NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  game_day        date NOT NULL REFERENCES daily_words (game_day),
  status          text NOT NULL DEFAULT 'playing' CHECK (status IN ('playing', 'won', 'lost')),
  first_guess_at  timestamptz NOT NULL,
  finished_at     timestamptz,
  UNIQUE (player_id, game_day),
  CHECK ((status = 'playing') = (finished_at IS NULL)),
  CHECK (finished_at IS NULL OR finished_at >= first_guess_at)
);
CREATE INDEX grids_game_day_idx ON grids (game_day);

-- Essais : au plus 6 par grille, idempotents grâce à guess_id (ADR-0011)
CREATE TABLE guesses (
  grid_id     uuid NOT NULL REFERENCES grids (id) ON DELETE CASCADE,
  position    smallint NOT NULL CHECK (position BETWEEN 1 AND 6),
  guess_id    uuid NOT NULL,
  word        text NOT NULL CHECK (word ~ '^[A-Z]{5,10}$'),
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (grid_id, position),
  UNIQUE (grid_id, guess_id)
);

-- Appartenance aux salons : un joueur figure dans le classement d'un salon
-- pour un jour dès qu'il y ouvre l'Activité
CREATE TABLE channel_memberships (
  channel_id  text NOT NULL CHECK (channel_id ~ '^[0-9]{1,20}$'),
  game_day    date NOT NULL REFERENCES daily_words (game_day),
  player_id   text NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  guild_id    text CHECK (guild_id ~ '^[0-9]{1,20}$'),
  joined_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_id, game_day, player_id)
);
CREATE INDEX channel_memberships_player_idx ON channel_memberships (player_id, game_day);
```

### Règles vérifiées par l'application

Certaines règles portent sur plusieurs tables et ne peuvent pas être exprimées par une contrainte simple. Elles sont appliquées par le service de partie, et couvertes par des tests :

- un essai a exactement la longueur du mot du jour de sa grille ;
- un essai n'est accepté que si sa grille est en cours ;
- la grille passe à `won` quand l'essai est le mot du jour, à `lost` au sixième essai sans succès.

## Requêtes clés

### Enregistrer un essai

Une seule transaction, qui garantit l'idempotence et l'ordre des essais, y compris si le même joueur joue sur deux appareils en même temps :

1. Créer la grille si elle n'existe pas encore (`INSERT … ON CONFLICT (player_id, game_day) DO NOTHING`), avec `first_guess_at`.
2. Verrouiller la grille (`SELECT … FOR UPDATE`). Les essais simultanés du même joueur sont ainsi traités l'un après l'autre.
3. Si un essai porte déjà ce `guess_id`, renvoyer son résultat sans rien modifier (idempotence).
4. Si la grille n'est plus en cours, refuser avec `GAME_OVER`.
5. Insérer l'essai à la position suivante.
6. Si la partie se termine, mettre à jour `status` et `finished_at`.

### Reprendre une grille

À chaque authentification, le serveur lit la grille du joueur pour le jour attribué et ses essais par ordre de `position`, puis recalcule les couleurs. La contrainte d'unicité `(player_id, game_day)` fournit l'index nécessaire.

### Classement d'un salon

Les 10 premiers, plus la ligne du joueur qui consulte s'il n'en fait pas partie. Les joueurs qui ont terminé sont classés (trouvé avant échec, puis nombre d'essais, puis temps) ; les autres suivent, sans rang, par ordre d'arrivée dans le salon.

```sql
WITH entries AS (
  SELECT m.player_id, p.display_name, g.status,
         (SELECT count(*) FROM guesses x WHERE x.grid_id = g.id)::int AS guess_count,
         g.finished_at - g.first_guess_at AS duration,
         m.joined_at
  FROM channel_memberships m
  JOIN players p ON p.id = m.player_id
  LEFT JOIN grids g ON g.player_id = m.player_id AND g.game_day = m.game_day
  WHERE m.channel_id = $1 AND m.game_day = $2
), ranked AS (
  SELECT *,
         CASE WHEN status IN ('won', 'lost') THEN
           rank() OVER (ORDER BY CASE status WHEN 'won' THEN 0 WHEN 'lost' THEN 1 ELSE 2 END,
                                 guess_count, duration)
         END AS rank,
         row_number() OVER (ORDER BY CASE status WHEN 'won' THEN 0 WHEN 'lost' THEN 1 ELSE 2 END,
                                     CASE WHEN status IN ('won', 'lost') THEN guess_count END,
                                     CASE WHEN status IN ('won', 'lost') THEN duration END,
                                     joined_at) AS display_order
  FROM entries
)
SELECT display_order, rank, display_name, coalesce(status, 'not_started') AS status, guess_count
FROM ranked
WHERE display_order <= 10 OR player_id = $3
ORDER BY display_order
```

Les paramètres sont le salon, le jour de jeu et le joueur qui consulte.

## Conservation et suppression

- **Suppression des données d'un joueur** : `DELETE FROM players WHERE id = …` supprime en cascade ses sessions, ses grilles, ses essais et ses appartenances aux salons. Testé.
- **Sessions expirées** : à purger régulièrement, grâce à l'index sur `expires_at`.
- **Durées de conservation** des grilles et des appartenances : à fixer avec la conformité RGPD, à l'étape 14.

## Questions reportées

| Question                                                                                                           | Étape |
| ------------------------------------------------------------------------------------------------------------------ | ----- |
| Remplissage de `daily_words` : calcul reproductible ou liste préparée à l'avance, règle de non-répétition des mots | 4     |
| Nom affiché : nom global Discord ou pseudonyme propre au serveur (qui demanderait une permission supplémentaire)   | 5     |
| Durées de conservation des données                                                                                 | 14    |
