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
  /**
   * Stem type for Lost Tapes tracks — drives the cassette tape color in
   * the player. One of: "drums" | "vocals" | "guitars" | "bass" | "full-stack"
   * Undefined for all non-Lost-Tapes tracks.
   */
  stem?: string;
}

// ── V2 Collection types ──────────────────────────────────────

export interface CollectionNFTAttribute {
  trait_type: string;
  value: string;
}

export interface CollectionNFT {
  serialNumber: number;
  tokenId: string;
  name: string;
  description: string;
  /** IPFS gateway URL for the PNG image */
  image: string;
  /** IPFS gateway URL for the GLB 3D model */
  modelUrl: string | null;
  owner: string;
  attributes: CollectionNFTAttribute[];
}

/** The 13 trait types on VCEEZY V2 NFTs */
export type V2TraitType =
  | "Background"
  | "Body"
  | "Gloves"
  | "Bandana"
  | "Pants"
  | "Shoes"
  | "Top"
  | "Helmet"
  | "Eyes"
  | "Glasses"
  | "Chain"
  | "Earrings"
  | "Nose Ring";

// ── Wallet ───────────────────────────────────────────────────

export interface WalletState {
  isConnected: boolean;
  accountId: string | null;
  balance: number | null;
  network: "testnet" | "mainnet";
}

