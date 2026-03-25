"use client";

// ============================================================
// VCEEZY V2 — useWallet hook + WalletProvider
// ============================================================
// Mirrors the usePlayer pattern: a context provider wraps the
// app, and useWallet() gives any descendant access to wallet
// state and actions.
//
// Connection state is persisted to localStorage so it survives
// hard refreshes.  The stored accountId is re-hydrated on mount
// and the wallet module is notified so the internal state stays
// consistent.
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

// ── Types ─────────────────────────────────────────────────────

interface WalletActions {
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  getBalance: () => Promise<void>;
}

export type WalletContextValue = WalletState & {
  isConnecting: boolean;
} & WalletActions;

// ── Constants ─────────────────────────────────────────────────

const STORAGE_KEY = "vceezy_wallet";

interface PersistedWallet {
  accountId: string;
  network: "testnet" | "mainnet";
  balance: number | null;
}

// ── Context ───────────────────────────────────────────────────

const WalletContext = createContext<WalletContextValue | null>(null);

// ── Provider ──────────────────────────────────────────────────

interface WalletProviderProps {
  children: ReactNode;
}

export function WalletProvider({ children }: WalletProviderProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [network, setNetwork] = useState<"testnet" | "mainnet">("testnet");

  // ── Hydrate persisted state on mount ────────────────────────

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
          setNetwork(saved.network ?? "testnet");
        }
      }
    } catch {
      // Ignore malformed storage
    }
  }, []);

  // ── Persist on change ────────────────────────────────────────

  useEffect(() => {
    if (isConnected && accountId) {
      const payload: PersistedWallet = { accountId, network, balance };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [isConnected, accountId, network, balance]);

  // ── Actions ──────────────────────────────────────────────────

  const connect = useCallback(async () => {
    if (isConnecting || isConnected) return;
    setIsConnecting(true);

    try {
      const result = await connectWallet();
      setIsConnected(true);
      setAccountId(result.accountId);
      setNetwork(result.network);

      // Fetch balance right after connecting
      const mockBalance = parseFloat(
        (Math.random() * 9000 + 100).toFixed(2)
      );
      setBalance(mockBalance);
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

  /**
   * Refreshes the HBAR balance for the connected account.
   *
   * Mock implementation returns a random balance.  Real
   * implementation will query the Mirror Node:
   *   GET /api/v1/accounts/{accountId}
   */
  const getBalance = useCallback(async () => {
    const id = getAccountId();
    if (!id) return;

    // Simulate a short mirror-node query
    await new Promise<void>((resolve) => setTimeout(resolve, 500));

    const freshBalance = parseFloat(
      (Math.random() * 9000 + 100).toFixed(2)
    );
    setBalance(freshBalance);
  }, []);

  // ── Context value ────────────────────────────────────────────

  const value: WalletContextValue = {
    isConnected,
    isConnecting,
    accountId,
    balance,
    network,
    connect,
    disconnect,
    getBalance,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}

// ── Hook ─────────────────────────────────────────────────────

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used inside <WalletProvider>");
  }
  return ctx;
}
