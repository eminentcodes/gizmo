export type NetworkId = "mainnet" | "testnet";

export interface NetworkLinks {
  arcade: string;
  hub: string;
  cards: string;
  docs: string;
}

export interface NetworkConfig {
  id: NetworkId;
  label: string;
  name: string;
  chainId: string;
  rpcUrl: string;
  rpcHost: string;
  gnowebUrl: string;
  arcadePkg: string;
  hubRealm: string;
  cardsRealm: string;
  appName: string;
  links: NetworkLinks;
  isTestnet: boolean;
}

function normalizeUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

function readHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function toGnowebUrl(gnowebUrl: string, pkgPath: string): string {
  return `${gnowebUrl}/${pkgPath.replace(/^gno\.land\//, "")}`;
}

const MAINNET_RPC_URL = normalizeUrl(
  process.env.NEXT_PUBLIC_GNO_RPC_URL || "https://rpc.gno.land",
);
const MAINNET_GNOBWEB_URL = normalizeUrl(
  process.env.NEXT_PUBLIC_GNOBWEB_URL || "https://gno.land",
);
const MAINNET_CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ID || "gnoland-1";
const MAINNET_ARCADE_PKG = process.env.NEXT_PUBLIC_ARCADE_PKG || "gno.land/p/gizmo/arcade";
const MAINNET_HUB_REALM = process.env.NEXT_PUBLIC_HUB_REALM || "gno.land/r/gizmo/hub";
const MAINNET_CARDS_REALM = process.env.NEXT_PUBLIC_CARDS_REALM || "gno.land/r/gizmo/cards";
const MAINNET_APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Gizmo Arcade";

const TESTNET_RPC_URL = normalizeUrl(
  process.env.NEXT_PUBLIC_TESTNET_GNO_RPC_URL || "https://rpc.onyx.testnets.gno.land:443",
);
const TESTNET_GNOBWEB_URL = normalizeUrl(
  process.env.NEXT_PUBLIC_TESTNET_GNOBWEB_URL || "https://latest.testnets.gno.land",
);
const TESTNET_CHAIN_ID = process.env.NEXT_PUBLIC_TESTNET_CHAIN_ID || "onyx-1";
const TESTNET_ARCADE_PKG =
  process.env.NEXT_PUBLIC_TESTNET_ARCADE_PKG || "gno.land/p/gizmo/arcade";
const TESTNET_HUB_REALM = process.env.NEXT_PUBLIC_TESTNET_HUB_REALM || "gno.land/r/gizmo/hub";
const TESTNET_CARDS_REALM = process.env.NEXT_PUBLIC_TESTNET_CARDS_REALM || "gno.land/r/gizmo/cards";
const TESTNET_APP_NAME =
  process.env.NEXT_PUBLIC_TESTNET_APP_NAME || process.env.NEXT_PUBLIC_APP_NAME || "Gizmo Arcade";

const configuredDefault = (process.env.NEXT_PUBLIC_DEFAULT_NETWORK || "mainnet").toLowerCase();

export const DEFAULT_NETWORK_ID: NetworkId = configuredDefault === "testnet" ? "testnet" : "mainnet";

function createNetwork(input: Omit<NetworkConfig, "rpcHost" | "links" | "isTestnet">): NetworkConfig {
  return {
    ...input,
    rpcHost: readHost(input.rpcUrl),
    isTestnet: input.id === "testnet",
    links: {
      arcade: toGnowebUrl(input.gnowebUrl, input.arcadePkg),
      hub: toGnowebUrl(input.gnowebUrl, input.hubRealm),
      cards: toGnowebUrl(input.gnowebUrl, input.cardsRealm),
      docs: "https://docs.gno.land",
    },
  };
}

export const NETWORKS: Record<NetworkId, NetworkConfig> = {
  mainnet: createNetwork({
    id: "mainnet",
    label: "Mainnet",
    name: "Gno Mainnet",
    chainId: MAINNET_CHAIN_ID,
    rpcUrl: MAINNET_RPC_URL,
    gnowebUrl: MAINNET_GNOBWEB_URL,
    arcadePkg: MAINNET_ARCADE_PKG,
    hubRealm: MAINNET_HUB_REALM,
    cardsRealm: MAINNET_CARDS_REALM,
    appName: MAINNET_APP_NAME,
  }),
  testnet: createNetwork({
    id: "testnet",
    label: "Testnet",
    name: "Onyx Testnet",
    chainId: TESTNET_CHAIN_ID,
    rpcUrl: TESTNET_RPC_URL,
    gnowebUrl: TESTNET_GNOBWEB_URL,
    arcadePkg: TESTNET_ARCADE_PKG,
    hubRealm: TESTNET_HUB_REALM,
    cardsRealm: TESTNET_CARDS_REALM,
    appName: TESTNET_APP_NAME,
  }),
};

export const NETWORK_LIST: readonly NetworkConfig[] = [NETWORKS.mainnet, NETWORKS.testnet];

export function isNetworkId(value: unknown): value is NetworkId {
  return value === "mainnet" || value === "testnet";
}
