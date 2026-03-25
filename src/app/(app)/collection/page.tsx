import { MOCK_TRACKS } from "@/data/tracks";
import NFTGrid from "@/components/collection/NFTGrid";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Archive | VCEEZY",
  description: "Browse the VCEEZY music NFT collection",
};

export default function CollectionPage() {
  return (
    <div className="pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <h1 className="font-heading text-3xl text-accent tracking-[4px] mb-2">ARCHIVE</h1>
      <p className="text-text-muted text-[10px] tracking-[2px] uppercase mb-8">1,111 pieces across three collections — Frequencies V1, V2, and Lost Tapes</p>
      <NFTGrid nfts={MOCK_TRACKS} />
    </div>
  );
}
