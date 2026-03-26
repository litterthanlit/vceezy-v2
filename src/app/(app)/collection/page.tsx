import CollectionClient from "@/components/collection/CollectionClient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Collection",
  description:
    "Browse the VCEEZY collection — 500 uniquely designed 3D NFTs, V1 classics, ultra rares, and special editions on Hedera.",
};

export default function CollectionPage() {
  return (
    <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-7xl mx-auto">
      <CollectionClient />
    </div>
  );
}
