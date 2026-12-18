import type {
  GameInfo,
  HouseStats,
  HubStats,
  LeaderboardEntry,
  MatchRecord,
  PlayerResponse,
  TableSnapshot,
} from "./types";
import type { NetworkConfig } from "./networks";

export class ChainQueryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChainQueryError";
  }
}

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function decodeBase64(value: string): string {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function describeRpcError(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["message", "msg", "error", "description", "log"]) {
      if (typeof record[key] === "string" && record[key]) return record[key] as string;
    }
    try {
      return JSON.stringify(value);
    } catch {
      return "RPC error";
    }
  }
  return String(value);
}

async function abciQuery(
  network: NetworkConfig,
  path: string,
  dataText: string,
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(network.rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "abci_query",
        // Over JSON-RPC, abci_query data is a base64-encoded byte array.
        params: { path, data: encodeBase64(dataText) },
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new ChainQueryError(`RPC HTTP ${response.status}`);

    const payload = (await response.json()) as {
      error?: unknown;
      result?: {
        response?: {
          ResponseBase?: { Error?: unknown; Data?: string | null };
          Data?: string | null;
        };
      };
    };
    if (payload.error) throw new ChainQueryError(describeRpcError(payload.error));

    const queryResponse = payload.result?.response;
    const base = queryResponse?.ResponseBase;
    if (base?.Error) throw new ChainQueryError(describeRpcError(base.Error));

    const data = base?.Data ?? queryResponse?.Data;
    if (!data) throw new ChainQueryError("ABCI query returned no data");
    return decodeBase64(data);
  } catch (error) {
    if (error instanceof ChainQueryError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ChainQueryError("RPC request timed out");
    }
    throw new ChainQueryError(error instanceof Error ? error.message : "RPC request failed");
  } finally {
    clearTimeout(timeout);
  }
}

function decodeEvalJSON<T>(raw: string): T {
  const parsed: unknown = JSON.parse(raw);
  // vm/qeval_json wraps each return value in a TypedValue. String returns
  // carry their payload in V.value, already JSON-encoded by the realm view.
  if (Array.isArray(parsed) && parsed.length > 0) {
    const first = parsed[0] as { V?: { value?: unknown } };
    if (first && typeof first === "object" && first.V && "value" in first.V) {
      const value = first.V.value;
      if (typeof value === "string") return JSON.parse(value) as T;
      return value as T;
    }
    return parsed as T;
  }
  if (typeof parsed === "string") return JSON.parse(parsed) as T;
  return parsed as T;
}

function decodeEvalText<T>(raw: string): T {
  const trimmed = raw.trim();
  let value: unknown;
  try {
    value = JSON.parse(trimmed);
  } catch {
    value = trimmed;
  }
  if (typeof value === "string") return JSON.parse(value) as T;
  if (value && typeof value === "object") return value as T;
  throw new ChainQueryError("vm/qeval returned an unexpected value");
}

async function evalJSON<T>(
  network: NetworkConfig,
  realm: string,
  expression: string,
): Promise<T> {
  const query = `${realm}.${expression}`;
  try {
    const raw = await abciQuery(network, "vm/qeval_json", query);
    return decodeEvalJSON<T>(raw);
  } catch (primaryError) {
    // Some nodes expose only the text query endpoint. Both return the exact
    // same realm string, so fall back before declaring the chain unreachable.
    try {
      const raw = await abciQuery(network, "vm/qeval", query);
      return decodeEvalText<T>(raw);
    } catch {
      throw primaryError;
    }
  }
}

function gnoString(value: string): string {
  return JSON.stringify(value);
}

export function getHubStats(network: NetworkConfig): Promise<HubStats> {
  return evalJSON<HubStats>(network, network.hubRealm, "GetStatsJSON()");
}

export function getGames(network: NetworkConfig): Promise<GameInfo[]> {
  return evalJSON<GameInfo[]>(network, network.hubRealm, "GetGamesJSON()");
}

export function getLeaderboard(network: NetworkConfig, limit = 50): Promise<LeaderboardEntry[]> {
  return evalJSON<LeaderboardEntry[]>(
    network,
    network.hubRealm,
    `GetLeaderboardJSON(${Math.trunc(limit)})`,
  );
}

export function getRecentMatches(network: NetworkConfig, limit = 10): Promise<MatchRecord[]> {
  return evalJSON<MatchRecord[]>(
    network,
    network.hubRealm,
    `GetRecentMatchesJSON(${Math.trunc(limit)})`,
  );
}

export function getPlayer(network: NetworkConfig, address: string): Promise<PlayerResponse> {
  return evalJSON<PlayerResponse>(
    network,
    network.hubRealm,
    `GetPlayerJSON(${gnoString(address)})`,
  );
}

export function getPlayerMatches(
  network: NetworkConfig,
  address: string,
  limit = 12,
): Promise<MatchRecord[]> {
  return evalJSON<MatchRecord[]>(
    network,
    network.hubRealm,
    `GetPlayerMatchesJSON(${gnoString(address)}, ${Math.trunc(limit)})`,
  );
}

export function getHouse(network: NetworkConfig): Promise<HouseStats> {
  return evalJSON<HouseStats>(network, network.cardsRealm, "GetHouseJSON()");
}

export function getGame(network: NetworkConfig, address: string): Promise<TableSnapshot> {
  return evalJSON<TableSnapshot>(
    network,
    network.cardsRealm,
    `GetGameJSON(${gnoString(address)})`,
  );
}
