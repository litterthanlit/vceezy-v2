"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { COLLECTION_BY_SERIAL, COLLECTION } from "@/data/collection";
import TerminalPanel from "@/components/ui/TerminalPanel";
import NFTCard from "@/components/collection/NFTCard";

export default function NFTDetailPage() {
  const params = useParams();
  const serial = Number(
    typeof params.id === "string"
      ? params.id
      : Array.isArray(params.id)
        ? params.id[0]
        : "0",
  );
  const nft = COLLECTION_BY_SERIAL[serial];

  if (!nft) {
    return (
      <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-6xl mx-auto">
        <Link
          href="/collection"
          className="text-sm dark:text-[9px] text-text-muted uppercase tracking-[2px] hover:text-text-primary dark:hover:text-text-secondary mb-8 inline-block"
        >
          ← Back to Collection
        </Link>
        <h1 className="font-heading text-3xl font-medium dark:font-normal text-text-primary dark:text-error tracking-tight dark:tracking-[3px] mt-8">
          NFT NOT FOUND
        </h1>
        <p className="text-text-muted text-sm dark:text-[10px] mt-2">
          The requested NFT does not exist in the archive.
        </p>
      </div>
    );
  }

  const related = COLLECTION.filter(
    (n) =>
      n.serialNumber !== nft.serialNumber &&
      Math.abs(n.serialNumber - nft.serialNumber) <= 4,
  ).slice(0, 4);

  return (
    <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-6xl mx-auto">
      {/* Back link */}
      <Link
        href="/collection"
        className="text-sm dark:text-[9px] text-text-muted uppercase tracking-[2px] hover:text-text-primary dark:hover:text-text-secondary mb-8 inline-block"
      >
        ← Back to Collection
      </Link>

      {/* Main 2-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-4">
        {/* Left: NFT image */}
        <TerminalPanel className="rounded-2xl dark:rounded-none">
          <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] rounded-xl dark:rounded-none border border-border overflow-hidden -mx-4 -my-4">
            <img
              src={nft.image}
              alt={nft.name}
              className="w-full h-full object-cover"
            />
          </div>
        </TerminalPanel>

        {/* Right: data readout */}
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl dark:text-4xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[3px]">
            {nft.name}
          </h1>
          <p className="text-text-secondary text-sm mt-1">Vceezy V2</p>
          <p className="text-text-muted text-sm dark:text-[10px] leading-relaxed mt-4 mb-6">
            {nft.description}
          </p>

          {/* NFT data */}
          <TerminalPanel header="nft data" className="rounded-2xl dark:rounded-none">
            {[
              { key: "Token ID", value: nft.tokenId },
              { key: "Serial", value: `#${nft.serialNumber} of 500` },
              { key: "Owner", value: nft.owner },
            ].map(({ key, value }) => (
              <div
                key={key}
                className="flex justify-between py-2 dark:py-1.5 text-sm dark:text-[10px]"
              >
                <span className="text-text-muted uppercase text-xs dark:text-[9px]">
                  {key}
                </span>
                <span className="text-text-secondary font-mono text-xs">
                  {value}
                </span>
              </div>
            ))}
          </TerminalPanel>

          {/* 3D model link */}
          {nft.modelUrl && (
            <a
              href={nft.modelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-4 font-body text-[13px] dark:text-[9px] uppercase tracking-[1px] dark:tracking-[2px] px-5 py-2.5 rounded-[--radius-button] bg-accent text-white hover:bg-accent/90 dark:bg-transparent dark:border dark:border-accent/30 dark:text-accent/60 dark:hover:border-accent/60 dark:hover:text-accent transition-all duration-150"
            >
              View 3D Model →
            </a>
          )}

          {/* Attributes — all 13 traits */}
          <div className="flex flex-wrap gap-2 mt-6">
            {nft.attributes.map((attr) => (
              <div
                key={attr.trait_type}
                className="border border-black/[0.08] dark:border-border px-3 py-2 rounded-xl dark:rounded-none"
              >
                <p className="text-[8px] text-text-muted uppercase tracking-[1px]">
                  {attr.trait_type}
                </p>
                <p className="text-[10px] text-text-secondary mt-0.5">
                  {attr.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* More from collection */}
      {related.length > 0 && (
        <div className="mt-16">
          <h2 className="font-heading text-xl text-text-primary dark:text-accent tracking-tight dark:tracking-[3px] font-medium dark:font-normal mb-2">
            <span className="dark:hidden">More from Collection</span>
            <span className="hidden dark:inline">MORE FROM ARCHIVE</span>
          </h2>
          <p className="text-text-muted text-[9px] uppercase tracking-[2px] mb-6">
            Nearby serials
          </p>

          <div className="flex gap-4 overflow-x-auto pb-2 lg:overflow-visible lg:grid lg:grid-cols-4 lg:pb-0">
            {related.map((r) => (
              <div key={r.serialNumber} className="min-w-[200px] lg:min-w-0">
                <NFTCard nft={r} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
