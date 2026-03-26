import { COLLECTION } from "@/data/collection";
import NFTGrid from "@/components/collection/NFTGrid";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Collection | VCEEZY",
  description:
    "Browse the VCEEZY V2 collection — 500 uniquely designed 3D NFTs on Hedera",
};

export default function CollectionPage() {
  return (
    <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-7xl mx-auto">
      <h1 className="font-heading text-3xl sm:text-4xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[4px] mb-2">
        <span className="dark:hidden">Collection</span>
        <span className="hidden dark:inline">ARCHIVE</span>
      </h1>
      <p className="text-text-muted text-sm dark:text-[10px] tracking-normal dark:tracking-[2px] dark:uppercase mb-8">
        500 uniquely designed 3D NFTs — Music + Fashion + Survival on Hedera
      </p>
      <NFTGrid nfts={COLLECTION} />
    </div>
  );
}
