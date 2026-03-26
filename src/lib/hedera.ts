// ============================================================
// VCEEZY V2 — Hedera mirror node queries (mainnet)
// ============================================================

import type { CollectionNFT } from "@/lib/types";

const MIRROR_NODE = "https://mainnet.mirrornode.hedera.com/api/v1";
export const VCEEZY_V2_TOKEN_ID = "0.0.1380808";
export const VCEEZY_TOKEN_ID = VCEEZY_V2_TOKEN_ID;

// V1 sub-collections
export const VCEEZY_V1_TOKEN_ID = "0.0.1465786"; // Main V1 (111 pieces)

export const VCEEZY_V1_CLASSIC_TOKENS = [
  { id: "0.0.577866", title: "College Bear", mint: 10 },
  { id: "0.0.577877", title: "Lote Bear", mint: 10 },
  { id: "0.0.577882", title: "Grod Bear", mint: 10 },
  { id: "0.0.577884", title: "808 Bear", mint: 10 },
  { id: "0.0.577887", title: "Fantasy Bear", mint: 10 },
  { id: "0.0.577897", title: "Veezus Bear", mint: 10 },
  { id: "0.0.577897", title: "Life of Bear", mint: 10 },
  { id: "0.0.577902", title: "Yay Bear", mint: 10 },
  { id: "0.0.577906", title: "King Bear", mint: 10 },
  { id: "0.0.577907", title: "ONDA Bear", mint: 10 },
];

export const VCEEZY_V1_ULTRA_RARE_TOKENS = [
  { id: "0.0.577926", title: "College Bear UR", mint: 1 },
  { id: "0.0.577930", title: "Lote Bear UR", mint: 1 },
  { id: "0.0.577939", title: "Grod Bear UR", mint: 1 },
  { id: "0.0.577946", title: "808 Bear UR", mint: 1 },
  { id: "0.0.577948", title: "Fantasy Bear UR", mint: 1 },
  { id: "0.0.577950", title: "Veezus Bear UR", mint: 1 },
  { id: "0.0.577954", title: "Life of Bear UR", mint: 1 },
  { id: "0.0.577955", title: "Yay Bear UR", mint: 1 },
  { id: "0.0.577958", title: "King Bear UR", mint: 1 },
  { id: "0.0.577962", title: "ONDA Bear UR", mint: 1 },
];

export const VCEEZY_V1_SPECIAL_TOKENS = [
  { id: "0.0.587039", title: "The One", mint: 1 },
  { id: "0.0.594002", title: "YGMI Club", mint: 15 },
  { id: "0.0.587289", title: "Vcente! UR #0", mint: 1 },
];

export const VCEEZY_VIP_GREEN_TOKENS = [
  "0.0.592666", "0.0.592668", "0.0.592669", "0.0.592665",
  "0.0.592668", "0.0.592671", "0.0.592673", "0.0.592674",
  "0.0.592678", "0.0.592679",
];

export const VCEEZY_VIP_SILVER_TOKENS = [
  "0.0.592680", "0.0.592682", "0.0.592683", "0.0.592685",
  "0.0.592687", "0.0.592693", "0.0.592697", "0.0.592701",
  "0.0.592703", "0.0.592706", "0.0.592709", "0.0.592711",
  "0.0.592716", "0.0.592721", "0.0.592723",
];

// All V1-era token IDs for ownership queries
export const ALL_V1_TOKEN_IDS = [
  VCEEZY_V1_TOKEN_ID,
  ...VCEEZY_V1_CLASSIC_TOKENS.map((t) => t.id),
  ...VCEEZY_V1_ULTRA_RARE_TOKENS.map((t) => t.id),
  ...VCEEZY_V1_SPECIAL_TOKENS.map((t) => t.id),
  ...VCEEZY_VIP_GREEN_TOKENS,
  ...VCEEZY_VIP_SILVER_TOKENS,
];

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
  accountId: string,
  tokenId: string = VCEEZY_V2_TOKEN_ID
): Promise<CollectionNFT[]> {
  let url: string | null =
    `${MIRROR_NODE}/accounts/${accountId}/nfts?token.id=${tokenId}&limit=100&order=asc`;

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

  const isV1 = tokenId === VCEEZY_V1_TOKEN_ID;
  const label = isV1 ? "VCEEZY V1" : "VCEEZY V2";

  return allNFTs.map((nft) => {
    let metadataStr = "";
    try {
      metadataStr = atob(nft.metadata);
    } catch {
      /* ignore decode errors */
    }

    // Build IPFS gateway URL — try multiple gateways for reliability
    let imageUrl = "";
    if (metadataStr.startsWith("ipfs://")) {
      const cid = metadataStr.replace("ipfs://", "");
      imageUrl = `https://nftstorage.link/ipfs/${cid}`;
    }

    return {
      serialNumber: nft.serial_number,
      tokenId: nft.token_id,
      name: `${label} #${nft.serial_number}`,
      description: "",
      image: imageUrl,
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
