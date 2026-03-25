"use client";

// ============================================================
// VCEEZY V2 — useNFTs hook
// ============================================================
// Provides access to NFTs owned by the connected wallet.
//
// useOwnedNFTs()
//   Returns NFTs for the current accountId by calling
//   queryNFTsForAccount from hedera.ts.  Refetches automatically
//   whenever the accountId changes.
//
//   When no NFTs are found via the real query (which is expected
//   in mock mode because the generated accountId won't match any
//   owner field), a seeded fallback picks 3 tracks from
//   MOCK_TRACKS so the UI always has something to show while
//   connected.
// ============================================================

import { useState, useEffect, useCallback } from "react";
import type { MusicNFT } from "@/lib/types";
import { useWallet } from "@/hooks/useWallet";
import { queryNFTsForAccount } from "@/lib/hedera";
import { MOCK_TRACKS } from "@/data/tracks";

// ── Types ─────────────────────────────────────────────────────

export interface OwnedNFTsResult {
  nfts: MusicNFT[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

// ── Fallback seeder ───────────────────────────────────────────

/**
 * Deterministically picks 3 mock tracks using the accountId as
 * a seed so the same wallet always sees the same "owned" NFTs.
 */
function pickFallbackNFTs(accountId: string): MusicNFT[] {
  // Use the last digits of the account number as a numeric seed
  const numericSeed = parseInt(accountId.replace(/\D/g, "").slice(-6), 10) || 0;
  const indices = [
    numericSeed % MOCK_TRACKS.length,
    (numericSeed + 2) % MOCK_TRACKS.length,
    (numericSeed + 5) % MOCK_TRACKS.length,
  ];
  // Deduplicate in case of collisions
  const unique = [...new Set(indices)];
  return unique.map((i) => MOCK_TRACKS[i]);
}

// ── Hook ─────────────────────────────────────────────────────

/**
 * Returns the NFTs owned by the currently connected wallet.
 *
 * @example
 * ```tsx
 * const { nfts, isLoading, error } = useOwnedNFTs();
 * if (isLoading) return <Spinner />;
 * return <NFTGrid nfts={nfts} />;
 * ```
 */
export function useOwnedNFTs(): OwnedNFTsResult {
  const { isConnected, accountId } = useWallet();

  const [nfts, setNfts] = useState<MusicNFT[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNFTs = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await queryNFTsForAccount(id);

      if (result.length > 0) {
        setNfts(result);
      } else {
        // No ownership match in mock data — use seeded fallback
        // so the connected wallet always has something to display.
        setNfts(pickFallbackNFTs(id));
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load NFTs";
      setError(message);
      setNfts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isConnected || !accountId) {
      setNfts([]);
      setError(null);
      return;
    }

    void fetchNFTs(accountId);
  }, [isConnected, accountId, fetchNFTs]);

  const refetch = useCallback(() => {
    if (accountId) void fetchNFTs(accountId);
  }, [accountId, fetchNFTs]);

  return { nfts, isLoading, error, refetch };
}
