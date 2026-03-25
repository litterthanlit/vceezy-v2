// ============================================================
// VCEEZY V2 — Hedera client helpers
// ============================================================
// All blockchain calls are currently mock/stub implementations.
// Real mirror-node and SDK calls will replace them in a later
// sprint once HashPack credentials are available.
// ============================================================

import type { MusicNFT } from "@/lib/types";
import { MOCK_TRACKS } from "@/data/tracks";

// ── Network resolution ────────────────────────────────────────

type HederaNetwork = "testnet" | "mainnet";

function resolveNetwork(): HederaNetwork {
  const env = process.env.NEXT_PUBLIC_HEDERA_NETWORK;
  if (env === "mainnet") return "mainnet";
  return "testnet";
}

// ── Client factory ────────────────────────────────────────────

/**
 * Returns a Hedera Client configured for the current network.
 *
 * In a production app you would supply operator credentials so
 * the client can submit fee-payer transactions.  For now the
 * client is returned without an operator — sufficient for
 * read-only queries and for building unsigned transactions that
 * HashPack will sign.
 */
export async function getHederaClient() {
  const { Client } = await import("@hashgraph/sdk");
  const network = resolveNetwork();
  if (network === "mainnet") {
    return Client.forMainnet();
  }
  return Client.forTestnet();
}

// ── NFT query ─────────────────────────────────────────────────

/**
 * Returns MusicNFTs owned by `accountId`.
 *
 * Current implementation: filters MOCK_TRACKS by the owner
 * field on the NFT metadata.  Real implementation will call
 * the Hedera Mirror Node REST API:
 *   GET /api/v1/accounts/{accountId}/nfts
 */
export async function queryNFTsForAccount(
  accountId: string
): Promise<MusicNFT[]> {
  // Simulate a short network round-trip
  await new Promise<void>((resolve) => setTimeout(resolve, 400));

  return MOCK_TRACKS.filter(
    (track) => track.nft.owner === accountId
  );
}

// ── Token info ────────────────────────────────────────────────

/**
 * Fetches token-level metadata for a given Hedera token ID.
 *
 * Placeholder — will call Mirror Node:
 *   GET /api/v1/tokens/{tokenId}
 */
export async function queryTokenInfo(tokenId: string): Promise<unknown> {
  await new Promise<void>((resolve) => setTimeout(resolve, 200));

  return {
    tokenId,
    name: "VCEEZY Music NFT",
    symbol: "VCEEZY",
    type: "NON_FUNGIBLE_UNIQUE",
    network: resolveNetwork(),
  };
}

// ── Mint transaction builder ──────────────────────────────────

interface MintTransactionDraft {
  tokenId: string;
  metadata: string;
  network: HederaNetwork;
  /** Populated once the real SDK call is wired up */
  transaction: null;
}

/**
 * Builds a draft transaction object for minting an NFT serial.
 *
 * Placeholder — will use `TokenMintTransaction` from the SDK
 * once an operator key is available.  Returns a plain object
 * today so callers can begin building UI against the shape.
 */
export async function prepareMintTransaction(
  tokenId: string,
  metadata: string
): Promise<MintTransactionDraft> {
  await new Promise<void>((resolve) => setTimeout(resolve, 100));

  return {
    tokenId,
    metadata,
    network: resolveNetwork(),
    transaction: null,
  };
}
