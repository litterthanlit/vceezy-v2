// ============================================================
// VCEEZY V2 — Hedera mirror node queries (mainnet)
// ============================================================

import type { CollectionNFT } from "@/lib/types";

const MIRROR_NODE = "https://mainnet.mirrornode.hedera.com/api/v1";
export const VCEEZY_TOKEN_ID = "0.0.1380808";

export async function getHederaClient() {
  const { Client } = await import("@hashgraph/sdk");
  return Client.forMainnet();
}

// Fetch HBAR balance (mirror node returns tinybars)
export async function queryAccountBalance(accountId: string): Promise<number> {
  const res = await fetch(`${MIRROR_NODE}/accounts/${accountId}`, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) throw new Error(`Mirror node error: ${res.status}`);
  const data = (await res.json()) as { balance?: { balance?: number } };
  const tinybars = data.balance?.balance ?? 0;
  return tinybars / 1e8;
}

// Fetch VCEEZY V2 NFTs owned by accountId
export interface MirrorNFT {
  serial_number: number;
  token_id: string;
  account_id: string;
  metadata: string; // base64-encoded
}

export async function queryNFTsForAccount(
  accountId: string
): Promise<CollectionNFT[]> {
  let url: string | null =
    `${MIRROR_NODE}/accounts/${accountId}/nfts?token.id=${VCEEZY_TOKEN_ID}&limit=100&order=asc`;

  const allNFTs: MirrorNFT[] = [];

  while (url) {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      if (res.status === 404) break;
      throw new Error(`Mirror node error: ${res.status}`);
    }

    const data = (await res.json()) as {
      nfts: MirrorNFT[];
      links?: { next?: string | null };
    };
    allNFTs.push(...data.nfts);
    url = data.links?.next
      ? `https://mainnet.mirrornode.hedera.com${data.links.next}`
      : null;
  }

  return allNFTs.map((nft) => {
    let metadataStr = "";
    try {
      metadataStr = atob(nft.metadata);
    } catch {
      /* ignore decode errors */
    }

    return {
      serialNumber: nft.serial_number,
      tokenId: nft.token_id,
      name: `VCEEZY V2 #${nft.serial_number}`,
      description: "",
      image: metadataStr.startsWith("ipfs://")
        ? `https://ipfs.io/ipfs/${metadataStr.replace("ipfs://", "")}`
        : "",
      modelUrl: null,
      owner: accountId,
      attributes: [],
    };
  });
}

// Fetch token-level metadata
export async function queryTokenInfo(tokenId: string): Promise<unknown> {
  const res = await fetch(`${MIRROR_NODE}/tokens/${tokenId}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Mirror node error: ${res.status}`);
  return res.json();
}

// Mint transaction builder (placeholder for future use)
interface MintTransactionDraft {
  tokenId: string;
  metadata: string;
  network: "mainnet";
  transaction: null;
}

export async function prepareMintTransaction(
  tokenId: string,
  metadata: string
): Promise<MintTransactionDraft> {
  return { tokenId, metadata, network: "mainnet", transaction: null };
}
