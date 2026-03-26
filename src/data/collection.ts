// ============================================================
// VCEEZY V2 — Real collection data (500 NFTs)
// Imported from Hedera Mirror Node via scripts/import-collection.ts
// ============================================================

import type { CollectionNFT } from "@/lib/types";
import collectionData from "./vceezy-v2-collection.json";

export const COLLECTION: CollectionNFT[] = collectionData as CollectionNFT[];

/** O(1) lookup by serial number */
export const COLLECTION_BY_SERIAL: Record<number, CollectionNFT> =
  Object.fromEntries(COLLECTION.map((nft) => [nft.serialNumber, nft]));

/** All unique values for a given trait type */
export function traitValues(traitType: string): string[] {
  const values = new Set<string>();
  for (const nft of COLLECTION) {
    const attr = nft.attributes.find((a) => a.trait_type === traitType);
    if (attr) values.add(attr.value);
  }
  return [...values].sort();
}
