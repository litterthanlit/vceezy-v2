// ============================================================
// VCEEZY V2 — Mock track / NFT data
// "Universe of Sound" collection
// ============================================================

import type { MusicNFT } from "@/lib/types";

export const MOCK_TRACKS: MusicNFT[] = [
  {
    id: "track-001",
    title: "Nebula Drift",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-1.jpg",
    audioUrl: "/audio/nebula-drift.mp3",
    duration: 214,
    genre: "Electronic",
    bpm: 128,
    description:
      "A hypnotic journey through swirling gas clouds and newborn stars. Layered synth pads dissolve into pulsing bass frequencies as the listener floats weightless through a purple nebula.",
    nft: {
      tokenId: "0.0.1234501",
      serialNumber: 1,
      edition: "1 of 50",
      rarity: "legendary",
      price: 3200,
      currency: "HBAR",
      mintDate: "2026-01-15",
      owner: "0.0.987654",
    },
    attributes: [
      { trait: "Mood", value: "Ethereal" },
      { trait: "Key", value: "F# Minor" },
      { trait: "Era", value: "Cosmic Age" },
      { trait: "Visual", value: "Nebula Purple" },
    ],
  },
  {
    id: "track-002",
    title: "Cosmic Frequency",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-2.jpg",
    audioUrl: "/audio/cosmic-frequency.mp3",
    duration: 187,
    genre: "Ambient",
    bpm: 95,
    description:
      "Tuned to 432Hz, this track resonates with the fundamental frequency of the cosmos. Warm analogue drones and crystalline arpeggios weave together into a meditative sound field.",
    nft: {
      tokenId: "0.0.1234502",
      serialNumber: 2,
      edition: "1 of 100",
      rarity: "rare",
      price: 850,
      currency: "HBAR",
      mintDate: "2026-01-22",
      owner: "0.0.876543",
    },
    attributes: [
      { trait: "Mood", value: "Meditative" },
      { trait: "Key", value: "A Major" },
      { trait: "Era", value: "Cosmic Age" },
      { trait: "Visual", value: "Cyan Waveform" },
    ],
  },
  {
    id: "track-003",
    title: "Solar Winds",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-3.jpg",
    audioUrl: "/audio/solar-winds.mp3",
    duration: 243,
    genre: "Progressive",
    bpm: 140,
    description:
      "Charged particles streaming from the sun at 400 km/s — translated into relentless, driving electronic music. A cascade of ascending leads builds toward a blinding climax.",
    nft: {
      tokenId: "0.0.1234503",
      serialNumber: 3,
      edition: "1 of 25",
      rarity: "cosmic",
      price: 5000,
      currency: "HBAR",
      mintDate: "2026-02-01",
    },
    attributes: [
      { trait: "Mood", value: "Intense" },
      { trait: "Key", value: "D Minor" },
      { trait: "Era", value: "Solar Epoch" },
      { trait: "Visual", value: "Gold Flare" },
    ],
  },
  {
    id: "track-004",
    title: "Void Echo",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-4.jpg",
    audioUrl: "/audio/void-echo.mp3",
    duration: 198,
    genre: "Dark Ambient",
    bpm: 72,
    description:
      "Deep in the intergalactic void, sounds travel for billions of years before dissipating. This track captures that infinite reverberation — silence with memory.",
    nft: {
      tokenId: "0.0.1234504",
      serialNumber: 4,
      edition: "1 of 200",
      rarity: "common",
      price: 50,
      currency: "HBAR",
      mintDate: "2026-02-08",
      owner: "0.0.765432",
    },
    attributes: [
      { trait: "Mood", value: "Introspective" },
      { trait: "Key", value: "C# Minor" },
      { trait: "Era", value: "The Void" },
      { trait: "Visual", value: "Deep Black" },
    ],
  },
  {
    id: "track-005",
    title: "Quantum Bloom",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-5.jpg",
    audioUrl: "/audio/quantum-bloom.mp3",
    duration: 226,
    genre: "Synthwave",
    bpm: 118,
    description:
      "At the quantum scale, particles bloom into existence and vanish in an instant. This track mirrors that subatomic dance — glitchy percussive stabs bloom into lush harmonic fields.",
    nft: {
      tokenId: "0.0.1234505",
      serialNumber: 5,
      edition: "1 of 75",
      rarity: "rare",
      price: 1100,
      currency: "HBAR",
      mintDate: "2026-02-14",
      owner: "0.0.654321",
    },
    attributes: [
      { trait: "Mood", value: "Euphoric" },
      { trait: "Key", value: "G Major" },
      { trait: "Era", value: "Quantum Era" },
      { trait: "Visual", value: "Pink Bloom" },
    ],
  },
  {
    id: "track-006",
    title: "Event Horizon",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-6.jpg",
    audioUrl: "/audio/event-horizon.mp3",
    duration: 311,
    genre: "Cinematic",
    bpm: 85,
    description:
      "At the edge of a black hole, time slows and bends. This extended cinematic piece stretches a single moment into an eternity — orchestral swells clashing against distorted low-end gravity.",
    nft: {
      tokenId: "0.0.1234506",
      serialNumber: 6,
      edition: "1 of 10",
      rarity: "cosmic",
      price: 4500,
      currency: "HBAR",
      mintDate: "2026-02-20",
    },
    attributes: [
      { trait: "Mood", value: "Awe-Inspiring" },
      { trait: "Key", value: "E Minor" },
      { trait: "Era", value: "Singularity" },
      { trait: "Visual", value: "Black Hole Ring" },
    ],
  },
  {
    id: "track-007",
    title: "Stardust Protocol",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-7.jpg",
    audioUrl: "/audio/stardust-protocol.mp3",
    duration: 174,
    genre: "Electronic",
    bpm: 132,
    description:
      "Every element heavier than hydrogen was forged in the heart of a dying star. This is the soundtrack of that creation — hard-hitting drums beneath shimmering melodic stardust.",
    nft: {
      tokenId: "0.0.1234507",
      serialNumber: 7,
      edition: "1 of 150",
      rarity: "common",
      price: 120,
      currency: "HBAR",
      mintDate: "2026-03-01",
      owner: "0.0.543210",
    },
    attributes: [
      { trait: "Mood", value: "Energetic" },
      { trait: "Key", value: "B Minor" },
      { trait: "Era", value: "Stellar" },
      { trait: "Visual", value: "Silver Dust" },
    ],
  },
  {
    id: "track-008",
    title: "Pulsar Signal",
    artist: "VCEEZY",
    coverUrl: "/images/covers/track-8.jpg",
    audioUrl: "/audio/pulsar-signal.mp3",
    duration: 259,
    genre: "Techno",
    bpm: 150,
    description:
      "Pulsars emit radiation with near-perfect periodicity — the universe's own metronome. VCEEZY locks to that cosmic rhythm and builds relentless, hypnotic techno around the signal.",
    nft: {
      tokenId: "0.0.1234508",
      serialNumber: 8,
      edition: "1 of 30",
      rarity: "legendary",
      price: 2750,
      currency: "HBAR",
      mintDate: "2026-03-10",
      owner: "0.0.432109",
    },
    attributes: [
      { trait: "Mood", value: "Hypnotic" },
      { trait: "Key", value: "A Minor" },
      { trait: "Era", value: "Deep Space" },
      { trait: "Visual", value: "Cyan Grid" },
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
