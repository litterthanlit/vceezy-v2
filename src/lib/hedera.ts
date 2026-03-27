// ============================================================
// VCEEZY V2 — Hedera mirror node queries (mainnet)
// ============================================================

import type { CollectionNFT } from "@/lib/types";

const MIRROR_NODE = "https://mainnet.mirrornode.hedera.com/api/v1";
export const VCEEZY_V2_TOKEN_ID = "0.0.1380808";
export const VCEEZY_TOKEN_ID = VCEEZY_V2_TOKEN_ID;

// V1 sub-collections
export const VCEEZY_V1_TOKEN_ID = "0.0.1465786"; // Main V1 (111 pieces)

// Serial-to-design mapping for the main V1 token (0.0.1465786)
// Serials 1-10: Ultra Rares (1 each). Serial 11: The One.
// Serials 12-111: 10 Classics × 10 editions each.
export const V1_SERIAL_MAP: { range: [number, number]; title: string; image: string }[] = [
  // Ultra Rares (1-10)
  { range: [1, 1], title: "College Bear UR", image: "/images/v1/ultra-rare/college-bear-ur.gif" },
  { range: [2, 2], title: "Late Bear UR", image: "/images/v1/ultra-rare/lote-bear-ur.gif" },
  { range: [3, 3], title: "Grad Bear UR", image: "/images/v1/ultra-rare/grod-bear-ur.gif" },
  { range: [4, 4], title: "808 Bear UR", image: "/images/v1/ultra-rare/808-bear-ur.gif" },
  { range: [5, 5], title: "Fantasy Bear UR", image: "/images/v1/ultra-rare/fantasy-bear-ur.gif" },
  { range: [6, 6], title: "Veezus Bear UR", image: "/images/v1/ultra-rare/veezus-bear-ur.gif" },
  { range: [7, 7], title: "Life of Bear UR", image: "/images/v1/ultra-rare/life-of-bear-ur.gif" },
  { range: [8, 8], title: "Yay Bear UR", image: "/images/v1/ultra-rare/yay-bear-ur.gif" },
  { range: [9, 9], title: "King Bear UR", image: "/images/v1/ultra-rare/king-bear-ur.gif" },
  { range: [10, 10], title: "ONDA Bear UR", image: "/images/v1/ultra-rare/onda-bear-ur.gif" },
  // The One (11)
  { range: [11, 11], title: "The One", image: "/images/v1/special/the-one.gif" },
  // Classics (12-111, 10 editions each)
  { range: [12, 21], title: "College Bear", image: "/images/v1/classics/college-bear.png" },
  { range: [22, 31], title: "Late Bear", image: "/images/v1/classics/lote-bear.png" },
  { range: [32, 41], title: "Grad Bear", image: "/images/v1/classics/grod-bear.png" },
  { range: [42, 51], title: "808 Bear", image: "/images/v1/classics/808-bear.png" },
  { range: [52, 61], title: "Fantasy Bear", image: "/images/v1/classics/fantasy-bear.png" },
  { range: [62, 71], title: "Veezus Bear", image: "/images/v1/classics/veezus-bear.png" },
  { range: [72, 81], title: "Life of Bear", image: "/images/v1/classics/life-of-bear.png" },
  { range: [82, 91], title: "Yay Bear", image: "/images/v1/classics/yay-bear.png" },
  { range: [92, 101], title: "King Bear", image: "/images/v1/classics/king-bear.png" },
  { range: [102, 111], title: "ONDA Bear", image: "/images/v1/classics/onda-bear.png" },
];

export function getV1SerialInfo(serial: number): { title: string; image: string } | null {
  const entry = V1_SERIAL_MAP.find((e) => serial >= e.range[0] && serial <= e.range[1]);
  return entry ? { title: entry.title, image: entry.image } : null;
}

export const VCEEZY_V1_CLASSIC_TOKENS = [
  { id: "0.0.577866", title: "College Bear", mint: 10, image: "/images/v1/classics/college-bear.png" },
  { id: "0.0.577877", title: "Late Bear", mint: 10, image: "/images/v1/classics/lote-bear.png" },
  { id: "0.0.577882", title: "Grad Bear", mint: 10, image: "/images/v1/classics/grod-bear.png" },
  { id: "0.0.577884", title: "808 Bear", mint: 10, image: "/images/v1/classics/808-bear.png" },
  { id: "0.0.577887", title: "Fantasy Bear", mint: 10, image: "/images/v1/classics/fantasy-bear.png" },
  { id: "0.0.577897", title: "Veezus Bear", mint: 10, image: "/images/v1/classics/veezus-bear.png" },
  { id: "0.0.577901", title: "Life of Bear", mint: 10, image: "/images/v1/classics/life-of-bear.png" },
  { id: "0.0.577902", title: "Yay Bear", mint: 10, image: "/images/v1/classics/yay-bear.png" },
  { id: "0.0.577906", title: "King Bear", mint: 10, image: "/images/v1/classics/king-bear.png" },
  { id: "0.0.577907", title: "ONDA Bear", mint: 10, image: "/images/v1/classics/onda-bear.png" },
];

export const VCEEZY_V1_ULTRA_RARE_TOKENS = [
  { id: "0.0.577926", title: "College Bear UR", mint: 1, image: "/images/v1/ultra-rare/college-bear-ur.gif" },
  { id: "0.0.577930", title: "Late Bear UR", mint: 1, image: "/images/v1/ultra-rare/lote-bear-ur.gif" },
  { id: "0.0.577939", title: "Grad Bear UR", mint: 1, image: "/images/v1/ultra-rare/grod-bear-ur.gif" },
  { id: "0.0.577946", title: "808 Bear UR", mint: 1, image: "/images/v1/ultra-rare/808-bear-ur.gif" },
  { id: "0.0.577948", title: "Fantasy Bear UR", mint: 1, image: "/images/v1/ultra-rare/fantasy-bear-ur.gif" },
  { id: "0.0.577950", title: "Veezus Bear UR", mint: 1, image: "/images/v1/ultra-rare/veezus-bear-ur.gif" },
  { id: "0.0.577954", title: "Life of Bear UR", mint: 1, image: "/images/v1/ultra-rare/life-of-bear-ur.gif" },
  { id: "0.0.577955", title: "Yay Bear UR", mint: 1, image: "/images/v1/ultra-rare/yay-bear-ur.gif" },
  { id: "0.0.577958", title: "King Bear UR", mint: 1, image: "/images/v1/ultra-rare/king-bear-ur.gif" },
  { id: "0.0.577962", title: "ONDA Bear UR", mint: 1, image: "/images/v1/ultra-rare/onda-bear-ur.gif" },
];

export const VCEEZY_V1_SPECIAL_TOKENS = [
  { id: "0.0.587039", title: "The One", mint: 1, image: "/images/v1/special/the-one.gif" },
  { id: "0.0.594002", title: "YGMI Club", mint: 15, image: "/images/v1/special/ygmi-club.gif" },
  { id: "0.0.587289", title: "Vcente! UR #0", mint: 1, image: "/images/v1/ultra-rare/vcente-ur-0.webp" },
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

export const VCEEZY_COLLAB_TOKENS = [
  { id: "0.0.1129808", title: "VCEEZY Punks" },
];

// All V1-era token IDs for ownership queries
export const ALL_V1_TOKEN_IDS = [
  VCEEZY_V1_TOKEN_ID,
  ...VCEEZY_V1_CLASSIC_TOKENS.map((t) => t.id),
  ...VCEEZY_V1_ULTRA_RARE_TOKENS.map((t) => t.id),
  ...VCEEZY_V1_SPECIAL_TOKENS.map((t) => t.id),
  ...VCEEZY_VIP_GREEN_TOKENS,
  ...VCEEZY_VIP_SILVER_TOKENS,
  ...VCEEZY_COLLAB_TOKENS.map((t) => t.id),
];

// Look up collection info for any token ID
export function getCollectionInfo(tokenId: string): { name: string; image: string; totalSupply: number } | null {
  if (tokenId === VCEEZY_V2_TOKEN_ID) return { name: "VCEEZY V2", image: "", totalSupply: 500 };
  if (tokenId === VCEEZY_V1_TOKEN_ID) {
    return { name: "VCEEZY V1", image: "", totalSupply: 111 };
  }
  const classic = VCEEZY_V1_CLASSIC_TOKENS.find((t) => t.id === tokenId);
  if (classic) return { name: `V1 Classic — ${classic.title}`, image: classic.image, totalSupply: classic.mint };
  const ur = VCEEZY_V1_ULTRA_RARE_TOKENS.find((t) => t.id === tokenId);
  if (ur) return { name: `V1 Ultra Rare — ${ur.title}`, image: ur.image, totalSupply: ur.mint };
  const special = VCEEZY_V1_SPECIAL_TOKENS.find((t) => t.id === tokenId);
  if (special) return { name: special.title, image: special.image, totalSupply: special.mint };
  if (VCEEZY_VIP_GREEN_TOKENS.includes(tokenId)) return { name: "VIP Membership Green", image: "/images/v1/special/vip-green.png", totalSupply: 10 };
  if (VCEEZY_VIP_SILVER_TOKENS.includes(tokenId)) return { name: "VIP Membership Silver", image: "/images/v1/special/vip-silver.png", totalSupply: 15 };
  const collab = VCEEZY_COLLAB_TOKENS.find((t) => t.id === tokenId);
  if (collab) return { name: collab.title, image: "", totalSupply: 9 };
  return null;
}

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

  const isV1 = ALL_V1_TOKEN_IDS.includes(tokenId);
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
