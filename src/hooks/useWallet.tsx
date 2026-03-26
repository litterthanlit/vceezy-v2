"use client";

// ============================================================
// VCEEZY V2 — useWallet hook + WalletProvider
// ============================================================
// Real HashConnect integration. Persists connection to
// localStorage for session continuity.
// ============================================================

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import type { WalletState } from "@/lib/types";
import {
  initWallet,
  connectWallet,
  disconnectWallet,
  getAccountId,
} from "@/lib/wallet";
import { queryAccountBalance } from "@/lib/hedera";

interface WalletActions {
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  getBalance: () => Promise<void>;
}

export type WalletContextValue = WalletState & {
  isConnecting: boolean;
} & WalletActions;

const STORAGE_KEY = "vceezy_wallet";

interface PersistedWallet {
  accountId: string;
  network: "testnet" | "mainnet";
  balance: number | null;
}

const WalletContext = createContext<WalletContextValue | null>(null);

interface WalletProviderProps {
  children: ReactNode;
}

export function WalletProvider({ children }: WalletProviderProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [network, setNetwork] = useState<"testnet" | "mainnet">("mainnet");

  // Hydrate persisted state on mount
  useEffect(() => {
    void initWallet();

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved: PersistedWallet = JSON.parse(raw);
        if (saved.accountId) {
          setIsConnected(true);
          setAccountId(saved.accountId);
          setBalance(saved.balance ?? null);
          setNetwork(saved.network ?? "mainnet");
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  // Persist on change
  useEffect(() => {
    if (isConnected && accountId) {
      const payload: PersistedWallet = { accountId, network, balance };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [isConnected, accountId, network, balance]);

  const connect = useCallback(async () => {
    if (isConnecting || isConnected) return;
    setIsConnecting(true);

    try {
      const result = await connectWallet();
      setIsConnected(true);
      setAccountId(result.accountId);
      setNetwork(result.network);

      // Fetch real HBAR balance
      try {
        const hbarBalance = await queryAccountBalance(result.accountId);
        setBalance(hbarBalance);
      } catch {
        setBalance(null);
      }
    } catch (err) {
      console.error("[wallet] Connection failed:", err);
    } finally {
      setIsConnecting(false);
    }
  }, [isConnecting, isConnected]);

  const disconnect = useCallback(async () => {
    await disconnectWallet();
    setIsConnected(false);
    setAccountId(null);
    setBalance(null);
  }, []);

  const getBalanceFn = useCallback(async () => {
    const id = getAccountId();
    if (!id) return;

    try {
      const hbarBalance = await queryAccountBalance(id);
      setBalance(hbarBalance);
    } catch {
      // Silent fail on balance refresh
    }
  }, []);

  const value: WalletContextValue = {
    isConnected,
    isConnecting,
    accountId,
    balance,
    network,
    connect,
    disconnect,
    getBalance: getBalanceFn,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used inside <WalletProvider>");
  }
  return ctx;
}
