"use client";

// ============================================================
// VCEEZY — useNFTs hooks (V1 + V2)
// ============================================================

import { useState, useEffect, useCallback } from "react";
import type { CollectionNFT } from "@/lib/types";
import { useWallet } from "@/hooks/useWallet";
import { queryNFTsForAccount, ALL_V1_TOKEN_IDS, VCEEZY_V2_TOKEN_ID } from "@/lib/hedera";
import { COLLECTION } from "@/data/collection";

export interface OwnedNFTsResult {
  nfts: CollectionNFT[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

function pickFallbackNFTs(accountId: string): CollectionNFT[] {
  if (COLLECTION.length === 0) return [];
  const numericSeed =
    parseInt(accountId.replace(/\D/g, "").slice(-6), 10) || 0;
  const indices = [
    numericSeed % COLLECTION.length,
    (numericSeed + 2) % COLLECTION.length,
    (numericSeed + 5) % COLLECTION.length,
  ];
  const unique = [...new Set(indices)];
  return unique.map((i) => COLLECTION[i]);
}

// V2 owned NFTs
export function useOwnedNFTs(): OwnedNFTsResult {
  const { isConnected, accountId } = useWallet();

  const [nfts, setNfts] = useState<CollectionNFT[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNFTs = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await queryNFTsForAccount(id, VCEEZY_V2_TOKEN_ID);

      if (result.length > 0) {
        setNfts(result);
      } else {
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

// V1 owned NFTs
export function useOwnedV1NFTs(): OwnedNFTsResult {
  const { isConnected, accountId } = useWallet();

  const [nfts, setNfts] = useState<CollectionNFT[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNFTs = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // Query all V1-era token IDs in parallel
      const results = await Promise.all(
        ALL_V1_TOKEN_IDS.map((tokenId) =>
          queryNFTsForAccount(id, tokenId).catch(() => [] as CollectionNFT[])
        )
      );
      const result = results.flat();
      setNfts(result);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load V1 NFTs";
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
