/**
 * Fetches all 500 VCEEZY V2 NFTs from the Hedera Mirror Node,
 * resolves IPFS metadata, and writes src/data/vceezy-v2-collection.json
 *
 * Usage: npx tsx scripts/import-collection.ts
 */

import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const TOKEN_ID = "0.0.1380808";
const MIRROR_HOST = "https://mainnet.mirrornode.hedera.com";
const CONCURRENCY = 5;
const MAX_RETRIES = 5;
const OUTPUT = resolve(__dirname, "../src/data/vceezy-v2-collection.json");

// ── Types ────────────────────────────────────────────────────

interface MirrorNFT {
  serial_number: number;
  account_id: string;
  metadata: string;
  token_id: string;
}

interface MirrorResponse {
  nfts: MirrorNFT[];
  links: { next?: string };
}

interface IPFSMetadata {
  name: string;
  description: string;
  image: string;
  attributes: { trait_type: string; value: string }[];
  files?: { uri: string; type: string }[];
}

interface CollectionEntry {
  serialNumber: number;
  tokenId: string;
  name: string;
  description: string;
  image: string;
  modelUrl: string | null;
  owner: string;
  attributes: { trait_type: string; value: string }[];
}

// ── Helpers ──────────────────────────────────────────────────

function ipfsToGateway(uri: string): string {
  const m = uri.match(/^ipfs:\/\/([^/]+)\/?(.*)$/);
  if (!m) return uri;
  const [, cid, path] = m;
  return path
    ? `https://${cid}.ipfs.dweb.link/${path}`
    : `https://${cid}.ipfs.dweb.link`;
}

/**
 * Converts a subdomain gateway URL to a path-based gateway URL
 * for use as a fallback when the primary gateway rate-limits.
 */
function toFallbackGateway(url: string): string {
  const m = url.match(/^https:\/\/([^.]+)\.ipfs\.dweb\.link\/(.*)$/);
  if (!m) return url;
  return `https://ipfs.io/ipfs/${m[1]}/${m[2]}`;
}

async function fetchWithRetry(
  url: string,
  retries = MAX_RETRIES,
): Promise<Response> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    // After 2 failed attempts on primary gateway, switch to fallback
    const fetchUrl = attempt > 2 ? toFallbackGateway(url) : url;
    try {
      const res = await fetch(fetchUrl);
      if (res.ok) return res;
      if (res.status === 429 || res.status >= 500) {
        const wait = attempt * 3000;
        console.warn(
          `  Retry ${attempt}/${retries} (${res.status}), waiting ${wait}ms`,
        );
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      throw new Error(`HTTP ${res.status} for ${fetchUrl}`);
    } catch (err) {
      if (attempt === retries) throw err;
      const wait = attempt * 3000;
      console.warn(`  Retry ${attempt}/${retries}: ${err}`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw new Error(`Failed after ${retries} retries: ${url}`);
}

// ── Mirror Node pagination ───────────────────────────────────

async function fetchAllSerials(): Promise<MirrorNFT[]> {
  const all: MirrorNFT[] = [];
  let url: string | null =
    `${MIRROR_HOST}/api/v1/tokens/${TOKEN_ID}/nfts?limit=100&order=asc`;

  while (url) {
    console.log(`  Mirror node: ${all.length} fetched…`);
    const res = await fetchWithRetry(url);
    const data: MirrorResponse = await res.json();
    all.push(...data.nfts);
    url = data.links.next ? `${MIRROR_HOST}${data.links.next}` : null;
  }

  return all;
}

// ── Concurrent batch processor ───────────────────────────────

async function processInBatches<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
      // Small delay to avoid hammering the gateway
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

// ── Main ─────────────────────────────────────────────────────

async function main() {
  console.log("=== VCEEZY V2 Collection Import ===\n");

  console.log("1. Fetching NFT serials from Hedera Mirror Node…");
  const mirrorNFTs = await fetchAllSerials();
  console.log(`   Found ${mirrorNFTs.length} NFTs\n`);

  console.log(
    `2. Resolving IPFS metadata (concurrency: ${CONCURRENCY})…`,
  );
  let done = 0;

  const collection = await processInBatches(
    mirrorNFTs,
    CONCURRENCY,
    async (nft): Promise<CollectionEntry> => {
      const metadataUri = Buffer.from(nft.metadata, "base64").toString("utf-8");
      const gatewayUrl = ipfsToGateway(metadataUri);
      const res = await fetchWithRetry(gatewayUrl);
      const meta: IPFSMetadata = await res.json();

      done++;
      if (done % 50 === 0 || done === mirrorNFTs.length) {
        console.log(`   ${done}/${mirrorNFTs.length} resolved`);
      }

      return {
        serialNumber: nft.serial_number,
        tokenId: nft.token_id,
        name: meta.name,
        description: meta.description,
        image: ipfsToGateway(meta.image),
        modelUrl: meta.files?.[0]?.uri
          ? ipfsToGateway(meta.files[0].uri)
          : null,
        owner: nft.account_id,
        attributes: meta.attributes,
      };
    },
  );

  collection.sort((a, b) => a.serialNumber - b.serialNumber);

  console.log(`\n3. Writing ${collection.length} NFTs to ${OUTPUT}`);
  writeFileSync(OUTPUT, JSON.stringify(collection, null, 2));
  console.log("   Done!\n");
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
