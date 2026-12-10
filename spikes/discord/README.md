# Prototype jetable Discord (issue #10)

Code exploratoire, **jamais fusionné dans `main`**. Il sert uniquement à vérifier les hypothèses dont dépend l'architecture de Dictum. Les conclusions sont consignées dans `docs/prototype-discord.md`.

| #   | Question                                                                                        |
| --- | ----------------------------------------------------------------------------------------------- |
| Q1  | Une connexion WebSocket passe-t-elle par le proxy de Discord (ordinateur, navigateur, mobile) ? |
| Q2  | Quelle latence ajoute le proxy ?                                                                |
| Q3  | Quelles informations le SDK fournit-il selon le contexte de lancement ?                         |
| Q4  | Que devient la connexion en arrière-plan sur mobile, ou lors d'une coupure réseau ?             |
| Q5  | Comment le SDK signale-t-il les arrivées et départs de participants ?                           |

## Fonctionnement

```
Client Discord ──> https://<client_id>.discordsays.com/.proxy/… ──> tunnel cloudflared ──> Vite :5173 ──> serveur :3001
```

Le client affiche ses mesures à l'écran et les envoie au serveur : tout ce qui se passe sur chaque appareil apparaît dans le terminal du serveur, une ligne JSON par événement.

## Lancement

Ce projet est volontairement hors du monorepo, d'où `--ignore-workspace`.

```bash
cp .env.example .env          # puis compléter les identifiants
pnpm install --ignore-workspace
pnpm server                   # terminal 1
pnpm client                   # terminal 2
pnpm tunnel                   # terminal 3 : noter l'URL https://….trycloudflare.com
```

L'URL du tunnel change à chaque lancement : il faut alors mettre à jour l'URL Mapping dans le portail Discord.

## Limite de mesure

Le tunnel cloudflared ajoute son propre trajet réseau. Les latences mesurées sont donc un majorant de la latence de production.
