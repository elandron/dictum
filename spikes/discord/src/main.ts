// Prototype jetable (issue #10) : client minimal pour vérifier les hypothèses liées à Discord.
// Toutes les observations sont affichées à l'écran ET envoyées au serveur, pour être
// consultables dans le terminal même quand le client tourne sur un autre appareil.

import { DiscordSDK } from "@discord/embedded-app-sdk";

const CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID;
const PING_INTERVAL_MS = 1_000;
const RECONNECT_DELAY_MS = 1_000;
const SAMPLE_SIZE = 100;

const logElement = document.querySelector<HTMLPreElement>("#log");
const statsElement = document.querySelector<HTMLPreElement>("#stats");

let socket: WebSocket | undefined;
let sequence = 0;
const roundTrips: number[] = [];
const startedAt = performance.now();

// --- Journal ------------------------------------------------------------------

function elapsed(): string {
  return `${((performance.now() - startedAt) / 1000).toFixed(1)} s`;
}

function log(event: string, data: Record<string, unknown> = {}): void {
  const line = `[${elapsed()}] ${event} ${JSON.stringify(data)}`;
  if (logElement !== null) logElement.textContent = `${line}\n${logElement.textContent}`;
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "report", event, data }));
  }
}

// --- Mesure de latence (Q2) ---------------------------------------------------

function percentile(sorted: number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)] ?? Number.NaN;
}

function recordRoundTrip(ms: number): void {
  roundTrips.push(ms);
  if (roundTrips.length > SAMPLE_SIZE) roundTrips.shift();

  const sorted = [...roundTrips].sort((a, b) => a - b);
  const stats = {
    samples: sorted.length,
    p50: Math.round(percentile(sorted, 50)),
    p95: Math.round(percentile(sorted, 95)),
    max: Math.round(sorted[sorted.length - 1] ?? Number.NaN),
  };
  if (statsElement !== null) {
    statsElement.textContent =
      `Aller-retour WebSocket (${String(stats.samples)} derniers pings)\n` +
      `médiane : ${String(stats.p50)} ms · 95e centile : ${String(stats.p95)} ms · max : ${String(stats.max)} ms`;
  }
  if (stats.samples % 20 === 0) log("rtt_stats", stats);
}

// --- WebSocket (Q1, Q4) -------------------------------------------------------

function connect(): void {
  const url = `wss://${location.host}/.proxy/ws`;
  const connectingAt = performance.now();
  const ws = new WebSocket(url);
  socket = ws;

  ws.addEventListener("open", () => {
    log("ws_open", {
      url,
      connectMs: Math.round(performance.now() - connectingAt),
    });
  });

  ws.addEventListener("message", (event: MessageEvent<string>) => {
    const message = JSON.parse(event.data) as {
      type?: string;
      clientTime?: number;
    };
    if (message.type === "pong" && typeof message.clientTime === "number") {
      recordRoundTrip(performance.now() - message.clientTime);
    }
  });

  ws.addEventListener("close", (event) => {
    log("ws_close", {
      code: event.code,
      reason: event.reason,
      wasClean: event.wasClean,
    });
    setTimeout(connect, RECONNECT_DELAY_MS);
  });

  ws.addEventListener("error", () => {
    log("ws_error");
  });
}

setInterval(() => {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(
      JSON.stringify({
        type: "ping",
        seq: sequence++,
        clientTime: performance.now(),
      }),
    );
  }
}, PING_INTERVAL_MS);

// Arrière-plan et réseau (Q4)
document.addEventListener("visibilitychange", () => {
  log("visibility", { state: document.visibilityState });
});
window.addEventListener("online", () => {
  log("network", { state: "online" });
});
window.addEventListener("offline", () => {
  log("network", { state: "offline" });
});

// --- Discord (Q3, Q5) ---------------------------------------------------------

async function setupDiscord(): Promise<void> {
  const sdk = new DiscordSDK(CLIENT_ID);
  await sdk.ready();
  log("sdk_ready", {
    instanceId: sdk.instanceId,
    channelId: sdk.channelId,
    guildId: sdk.guildId,
    platform: sdk.platform,
  });

  const { code } = await sdk.commands.authorize({
    client_id: CLIENT_ID,
    response_type: "code",
    state: "",
    prompt: "none",
    scope: ["identify"],
  });

  const response = await fetch("/.proxy/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    log("token_error", { status: response.status });
    return;
  }
  const { access_token: accessToken } = (await response.json()) as {
    access_token: string;
  };

  const auth = await sdk.commands.authenticate({ access_token: accessToken });
  log("authenticated", { userId: auth.user.id, username: auth.user.username });

  const { participants } = await sdk.commands.getInstanceConnectedParticipants();
  log("participants_initial", {
    ids: participants.map((participant) => participant.id),
  });

  await sdk.subscribe("ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE", (event) => {
    log("participants_update", {
      ids: event.participants.map((participant) => participant.id),
    });
  });
}

// La connexion WebSocket est ouverte d'abord, pour que les étapes Discord soient
// journalisées côté serveur. Une erreur Discord n'empêche pas les mesures réseau.
connect();
setupDiscord().catch((error: unknown) => {
  log("discord_error", { error: String(error) });
});
