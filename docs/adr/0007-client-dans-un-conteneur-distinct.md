# ADR-0007 : Servir le client web dans un conteneur distinct du serveur de jeu

- **Statut** : Accepté
- **Date** : 2026-12-12

## Contexte

Le client web de Dictum est un ensemble de fichiers statiques (HTML, JavaScript, CSS) produits par Vite. Le serveur de jeu maintient des connexions WebSocket avec état : le redémarrer coupe toutes les parties en cours, ce qui impose une reconnexion à chaque joueur. Toutes les requêtes arrivent par le proxy de Discord vers une même adresse, puis sont aiguillées par un reverse proxy (Traefik).

## Options envisagées

1. **Le serveur de jeu sert aussi les fichiers du client** : une seule image et un seul conteneur, la solution la plus simple à déployer.
2. **Un conteneur distinct pour le client** : un serveur de fichiers statiques léger, Traefik aiguillant `/api` et `/ws` vers le serveur de jeu et le reste vers le client.

## Décision

Option 2. Le client est servi par son propre conteneur, construit à partir d'une image distincte.

La raison principale : avec l'option 1, chaque correction de l'interface imposerait de redémarrer le serveur de jeu, et donc de couper toutes les connexions. Avec l'option 2, le client et le serveur se déploient indépendamment. Une modification de l'interface ne touche pas aux parties en cours.

## Conséquences

- Deux images Docker à construire et à publier, et un conteneur de plus à exploiter.
- Traefik aiguille les requêtes selon le chemin : `/api` et `/ws` vers le serveur de jeu, tout le reste vers le client.
- Le serveur de fichiers statiques sera choisi à l'étape 11.
- En phase 2, les deux parties pourront être dimensionnées séparément : des fichiers statiques d'un côté, des connexions avec état de l'autre.
- Une modification du protocole qui touche à la fois le client et le serveur devra rester compatible pendant la courte période où les deux versions coexistent. Ce point sera traité avec le protocole (sous-étape 2.4).
