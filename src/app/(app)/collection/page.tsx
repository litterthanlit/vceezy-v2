import CollectionClient from "@/components/collection/CollectionClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Collection | VCEEZY",
  description:
    "Browse the VCEEZY V2 collection — 500 uniquely designed 3D NFTs on Hedera",
};

export default function CollectionPage() {
  return (
    <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-7xl mx-auto">
      <CollectionClient />
    </div>
  );
}
