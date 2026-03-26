import { MOCK_TRACKS } from "@/data/tracks";
import NFTGrid from "@/components/collection/NFTGrid";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Collection | VCEEZY",
  description: "Browse the VCEEZY music NFT collection",
};

export default function CollectionPage() {
  return (
    <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-6xl mx-auto">
      <h1 className="font-heading text-3xl sm:text-4xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[4px] mb-2">
        <span className="dark:hidden">Collection</span>
        <span className="hidden dark:inline">ARCHIVE</span>
      </h1>
      <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase mb-8">1,111 pieces across three collections — Frequencies V1, V2, and Lost Tapes</p>
      <NFTGrid nfts={MOCK_TRACKS} />
    </div>
  );
}
