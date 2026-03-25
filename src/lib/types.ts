// ============================================================
// VCEEZY V2 — Core TypeScript types
// ============================================================

export interface Track {
  id: string;
  title: string;
  artist: string;
  coverUrl: string;
  audioUrl: string;
  /** Duration in seconds */
  duration: number;
  genre: string;
  bpm: number;
}

export interface NFTMetadata {
  tokenId: string;
  serialNumber: number;
  /** e.g. "1 of 50" */
  edition: string;
  rarity: "common" | "rare" | "legendary" | "cosmic";
  /** Price in HBAR */
  price: number;
  currency: string;
  mintDate?: string;
  owner?: string;
}

export interface MusicNFT extends Track {
  nft: NFTMetadata;
  description: string;
  attributes: { trait: string; value: string }[];
}

export interface WalletState {
  isConnected: boolean;
  accountId: string | null;
  balance: number | null;
  network: "testnet" | "mainnet";
}

