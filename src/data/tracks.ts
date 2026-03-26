// ============================================================
// VCEEZY V2 — Mock track / NFT data
// Frequencies V1, Frequencies V2, and Lost Tapes collections
// ============================================================

import type { MusicNFT } from "@/lib/types";

export const MOCK_TRACKS: MusicNFT[] = [
  {
    id: "track-001",
    title: "Frequency 001",
    artist: "Vcente!",
    coverUrl: "/images/covers/track-1.jpg",
    audioUrl: "/audio/frequency-001.mp3",
    duration: 187,
    genre: "Electronic",
    bpm: 120,
    description:
      "The opening piece of the VCEEZY genesis collection. One of 111 limited 2D NFTs minted in November 2021 — the first music NFT community on Hedera. Sold out instantly.",
    nft: {
      tokenId: "0.0.1234501",
      serialNumber: 1,
      edition: "1 of 111",
      rarity: "common",
      price: 120,
      currency: "HBAR",
      mintDate: "2021-11-01",
      owner: "0.0.987654",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2021" },
      { trait: "Mood", value: "Emergent" },
      { trait: "Stem", value: "Drums" },
    ],
    stem: "drums",
  },
  {
    id: "track-002",
    title: "Lost Tape: Vocals",
    artist: "Vcente!",
    coverUrl: "/images/covers/track-2.jpg",
    audioUrl: "/audio/frequency-047.mp3",
    duration: 214,
    genre: "Lo-Fi",
    bpm: 88,
    description:
      "Mid-run piece from the V1 genesis collection. Part of the 111-piece drop that sold out instantly in November 2021 — VCEEZY's founding moment on the Hedera network.",
    nft: {
      tokenId: "0.0.1234502",
      serialNumber: 47,
      edition: "1 of 111",
      rarity: "rare",
      price: 850,
      currency: "HBAR",
      mintDate: "2021-11-01",
      owner: "0.0.876543",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2021" },
      { trait: "Mood", value: "Reflective" },
      { trait: "Stem", value: "Vocals" },
    ],
    stem: "vocals",
  },
  {
    id: "track-003",
    title: "Lost Tape: Guitars",
    artist: "Vcente!",
    coverUrl: "/images/covers/track-3.jpg",
    audioUrl: "/audio/frequency-111.mp3",
    duration: 243,
    genre: "Ambient",
    bpm: 72,
    description:
      "The final piece of the V1 genesis collection. NFT #111 of 111 — the last token from the sold-out November 2021 drop that launched VCEEZY as the first music NFT community on Hedera.",
    nft: {
      tokenId: "0.0.1234503",
      serialNumber: 111,
      edition: "1 of 111",
      rarity: "legendary",
      price: 3200,
      currency: "HBAR",
      mintDate: "2021-11-01",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2021" },
      { trait: "Mood", value: "Transcendent" },
      { trait: "Stem", value: "Guitars" },
    ],
    stem: "guitars",
  },
  {
    id: "track-004",
    title: "Lost Tape: Bass",
    artist: "Vcente!",
    coverUrl: "/images/covers/track-4.jpg",
    audioUrl: "/audio/dimensions.mp3",
    duration: 198,
    genre: "Future Bass",
    bpm: 130,
    description:
      "From the V2 expansion — 500 handcrafted 3D NFTs released in 2022. Sold out instantly, bringing the total VCEEZY collection to 1,000 pieces. A leap from 2D into three dimensions.",
    nft: {
      tokenId: "0.0.1234504",
      serialNumber: 112,
      edition: "1 of 500",
      rarity: "common",
      price: 50,
      currency: "HBAR",
      mintDate: "2022-03-01",
      owner: "0.0.765432",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2022" },
      { trait: "Mood", value: "Expansive" },
      { trait: "Stem", value: "Bass" },
    ],
    stem: "bass",
  },
  {
    id: "track-005",
    title: "Lost Tape: The Liftoff",
    artist: "Vcente!",
    coverUrl: "/images/covers/track-5.jpg",
    audioUrl: "/audio/the-liftoff.mp3",
    duration: 226,
    genre: "Hip-Hop",
    bpm: 95,
    description:
      "Named for the first token-gated concert series on Hedera, co-founded by VCEEZY in 2023. Featured Grammy-nominated Nikki Flores and Heartbreak Alumni — a landmark moment for Web3 music.",
    nft: {
      tokenId: "0.0.1234505",
      serialNumber: 300,
      edition: "1 of 500",
      rarity: "rare",
      price: 1100,
      currency: "HBAR",
      mintDate: "2022-06-01",
      owner: "0.0.654321",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2022" },
      { trait: "Mood", value: "Anthemic" },
      { trait: "Stem", value: "Vocals" },
    ],
    stem: "vocals",
  },
  {
    id: "track-006",
    title: "Lost Tape: HIP-920",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-6.jpg",
    audioUrl: "/audio/hip-920.mp3",
    duration: 311,
    genre: "Experimental",
    bpm: 85,
    description:
      "A tribute to HIP-920, the music NFT metadata standard on Hedera co-authored by VCEEZY in 2024. The sound of protocol — structure, innovation, and the architecture of ownership.",
    nft: {
      tokenId: "0.0.1234506",
      serialNumber: 611,
      edition: "1 of 500",
      rarity: "legendary",
      price: 4500,
      currency: "HBAR",
      mintDate: "2022-09-01",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2022" },
      { trait: "Mood", value: "Structural" },
      { trait: "Stem", value: "Guitars" },
    ],
    stem: "guitars",
  },
  {
    id: "track-007",
    title: "Lost Tape: Foundation",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-7.jpg",
    audioUrl: "/audio/lost-tape-foundation.mp3",
    duration: 174,
    genre: "Electronic",
    bpm: 132,
    description:
      "Step 1 of 5 in LOST TAPES — the first dynamic Web3 music experience. The Foundation stem: drums only. Fans unlock this layer first, beginning the collaborative journey toward the complete track.",
    // Stem type drives the cassette tape color in the player (see CassetteTape.tsx)
    stem: "drums",
    nft: {
      tokenId: "0.0.1234507",
      serialNumber: 1112,
      edition: "1 of 500",
      rarity: "cosmic",
      price: 2750,
      currency: "HBAR",
      mintDate: "2025-01-01",
      owner: "0.0.543210",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2025" },
      { trait: "Mood", value: "Raw" },
      { trait: "Stem", value: "Foundation (Drums)" },
    ],
  },
  {
    id: "track-008",
    title: "Lost Tape: Full Stack",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-8.jpg",
    audioUrl: "/audio/lost-tape-full-stack.mp3",
    duration: 259,
    genre: "Electronic",
    bpm: 132,
    description:
      "The completed LOST TAPES experience — all five stems unlocked: Foundation, Vocals, Guitars, Full Stack, and Completion. The culmination of VCEEZY's interactive collaborative vision for Web3 music.",
    // Stem type drives the cassette tape color in the player (see CassetteTape.tsx)
    stem: "full-stack",
    nft: {
      tokenId: "0.0.1234508",
      serialNumber: 1611,
      edition: "1 of 500",
      rarity: "cosmic",
      price: 5000,
      currency: "HBAR",
      mintDate: "2025-06-01",
    },
    attributes: [
      { trait: "Collection", value: "Lost Tapes" },
      { trait: "Era", value: "2025" },
      { trait: "Mood", value: "Complete" },
      { trait: "Stem", value: "Full Stack" },
    ],
  },
];

/** Lookup map for O(1) access by track id */
export const TRACKS_BY_ID: Record<string, MusicNFT> = Object.fromEntries(
  MOCK_TRACKS.map((track) => [track.id, track])
);

/** Tracks grouped by rarity */
export const TRACKS_BY_RARITY = {
  cosmic:    MOCK_TRACKS.filter((t) => t.nft.rarity === "cosmic"),
  legendary: MOCK_TRACKS.filter((t) => t.nft.rarity === "legendary"),
  rare:      MOCK_TRACKS.filter((t) => t.nft.rarity === "rare"),
  common:    MOCK_TRACKS.filter((t) => t.nft.rarity === "common"),
} as const;
