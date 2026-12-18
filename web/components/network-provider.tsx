"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_NETWORK_ID,
  NETWORKS,
  isNetworkId,
  type NetworkConfig,
  type NetworkId,
} from "@/lib/networks";

const STORAGE_KEY = "gizmo.network";

interface NetworkContextValue {
  networkId: NetworkId;
  network: NetworkConfig;
  ready: boolean;
  setNetwork: (id: NetworkId) => void;
  toggleNetwork: () => void;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [networkId, setNetworkId] = useState<NetworkId>(DEFAULT_NETWORK_ID);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isNetworkId(stored) && stored !== DEFAULT_NETWORK_ID) {
        setNetworkId(stored);
      }
    } catch {
      // Storage can be unavailable in private browsing; fall back to the build default.
    }
    setReady(true);
  }, []);

  const setNetwork = useCallback((id: NetworkId) => {
    setNetworkId(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Keep the in-memory selection even if storage is blocked.
    }
  }, []);

  const toggleNetwork = useCallback(() => {
    setNetwork(networkId === "mainnet" ? "testnet" : "mainnet");
  }, [networkId, setNetwork]);

  const value = useMemo<NetworkContextValue>(
    () => ({
      networkId,
      network: NETWORKS[networkId],
      ready,
      setNetwork,
      toggleNetwork,
    }),
    [networkId, ready, setNetwork, toggleNetwork],
  );

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>;
}

export function useNetwork(): NetworkContextValue {
  const context = useContext(NetworkContext);
  if (!context) throw new Error("useNetwork must be used inside NetworkProvider");
  return context;
}
