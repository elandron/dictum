// Prototype jetable (issue #10) : serveur minimal pour vérifier les hypothèses liées à Discord.
// - POST /api/token : échange du code OAuth2 contre un jeton (le secret reste côté serveur).
// - WebSocket /ws : répond aux pings du client et journalise tout ce que les clients rapportent.
// Chaque événement est écrit sur une ligne JSON, pour pouvoir analyser les mesures ensuite.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer, type RawData, type WebSocket } from "ws";

const PORT = 3001;
const HEARTBEAT_INTERVAL_MS = 5_000;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    console.error(`La variable ${name} doit être définie dans .env`);
    process.exit(1);
  }
  return value;
}

const clientId = requireEnv("DISCORD_CLIENT_ID");
const clientSecret = requireEnv("DISCORD_CLIENT_SECRET");

function log(event: string, data: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ time: new Date().toISOString(), event, ...data }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function handleTokenExchange(req: IncomingMessage, res: ServerResponse): Promise<void> {
  let code: unknown;
  try {
    const body: unknown = JSON.parse(await readBody(req));
    code = isRecord(body) ? body["code"] : undefined;
  } catch {
    sendJson(res, 400, { error: "corps JSON invalide" });
    return;
  }
  if (typeof code !== "string") {
    sendJson(res, 400, { error: "code manquant" });
    return;
  }

  const response = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
    }),
  });
  const data: unknown = await response.json();
  const accessToken = isRecord(data) ? data["access_token"] : undefined;

  if (!response.ok || typeof accessToken !== "string") {
    log("token_error", { status: response.status });
    sendJson(res, 502, { error: "échange du code refusé par Discord" });
    return;
  }
  log("token_ok");
  sendJson(res, 200, { access_token: accessToken });
}

const server = createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/token") {
    handleTokenExchange(req, res).catch((error: unknown) => {
      log("token_exception", { error: String(error) });
      sendJson(res, 500, { error: "erreur interne" });
    });
    return;
  }
  sendJson(res, 404, { error: "introuvable" });
});

// --- WebSocket -------------------------------------------------------------

const wss = new WebSocketServer({ server, path: "/ws" });
const alive = new WeakMap<WebSocket, boolean>();
let nextConnectionId = 1;

function rawToString(raw: RawData): string {
  if (Buffer.isBuffer(raw)) return raw.toString("utf8");
  if (Array.isArray(raw)) return Buffer.concat(raw).toString("utf8");
  return Buffer.from(raw).toString("utf8");
}

wss.on("connection", (socket, req) => {
  const id = nextConnectionId++;
  const openedAt = Date.now();
  alive.set(socket, true);
  log("ws_open", { id, forwardedFor: req.headers["x-forwarded-for"] ?? null });

  // Réponse au ping de protocole (niveau WebSocket) : la connexion est vivante
  socket.on("pong", () => alive.set(socket, true));

  socket.on("message", (raw) => {
    let message: unknown;
    try {
      message = JSON.parse(rawToString(raw));
    } catch {
      return;
    }
    if (!isRecord(message)) return;

    if (message["type"] === "ping") {
      socket.send(
        JSON.stringify({
          type: "pong",
          seq: message["seq"],
          clientTime: message["clientTime"],
          serverTime: Date.now(),
        }),
      );
    } else if (message["type"] === "report") {
      log("client_report", {
        id,
        clientEvent: message["event"],
        data: message["data"],
      });
    }
  });

  socket.on("close", (code, reason) => {
    log("ws_close", {
      id,
      code,
      reason: reason.toString("utf8"),
      durationMs: Date.now() - openedAt,
    });
  });
});

// Détection des connexions mortes (Q4) : une connexion qui ne répond pas à deux
// pings consécutifs est fermée, et le délai est visible dans les logs.
setInterval(() => {
  for (const socket of wss.clients) {
    if (alive.get(socket) === false) {
      log("ws_dead", { note: "pas de réponse au ping de protocole" });
      socket.terminate();
      continue;
    }
    alive.set(socket, false);
    socket.ping();
  }
}, HEARTBEAT_INTERVAL_MS);

server.listen(PORT, () => {
  log("server_listening", { port: PORT });
});
