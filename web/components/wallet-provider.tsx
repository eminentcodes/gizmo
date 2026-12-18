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
import { connectAdena, getAdena, restoreAdena } from "@/lib/adena";
import { useNetwork } from "./network-provider";

const STORAGE_KEY = "gizmo.wallet.connected";

interface WalletContextValue {
  address: string | null;
  connecting: boolean;
  available: boolean;
  ready: boolean;
  error: string | null;
  connect: () => Promise<string | null>;
  disconnect: () => void;
  clearError: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function readFlag(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeFlag(on: boolean) {
  try {
    if (on) window.localStorage.setItem(STORAGE_KEY, "1");
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private browsing; wallet state still lives in memory.
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const { network } = useNetwork();
  const [address, setAddress] = useState<string | null>(null);
  const [available, setAvailable] = useState(false);
  const [ready, setReady] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const sync = () => setAvailable(Boolean(getAdena()));
    sync();
    const timer = window.setTimeout(sync, 500);
    window.addEventListener("focus", sync);

    if (getAdena() && readFlag()) {
      restoreAdena()
        .then((restored) => {
          if (!alive) return;
          if (restored) setAddress(restored);
          else writeFlag(false);
        })
        .finally(() => {
          if (alive) setReady(true);
        });
    } else {
      setReady(true);
    }

    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.removeEventListener("focus", sync);
    };
  }, []);

  useEffect(() => {
    setError(null);
  }, [network.id]);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const nextAddress = await connectAdena(network.appName);
      setAddress(nextAddress);
      writeFlag(true);
      setAvailable(true);
      return nextAddress;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not connect to Adena");
      return null;
    } finally {
      setConnecting(false);
    }
  }, [network.appName]);

  const disconnect = useCallback(() => {
    writeFlag(false);
    setAddress(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<WalletContextValue>(
    () => ({ address, connecting, available, ready, error, connect, disconnect, clearError }),
    [address, available, clearError, connect, connecting, disconnect, error, ready],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const context = useContext(WalletContext);
  if (!context) throw new Error("useWallet must be used inside WalletProvider");
  return context;
}
