"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { TRACKS_BY_ID, MOCK_TRACKS } from "@/data/tracks";
import TerminalPanel from "@/components/ui/TerminalPanel";
import TerminalButton from "@/components/ui/TerminalButton";
import TerminalBadge from "@/components/ui/TerminalBadge";
import NFTCard from "@/components/collection/NFTCard";

export default function NFTDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : Array.isArray(params.id) ? params.id[0] : "";
  const track = TRACKS_BY_ID[id];

  if (!track) {
    return (
      <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-6xl mx-auto">
        <Link
          href="/collection"
          className="text-sm dark:text-[9px] text-text-muted uppercase tracking-[2px] hover:text-text-primary dark:hover:text-text-secondary mb-8 inline-block"
        >
          ← Back to Collection
        </Link>
        <h1 className="font-heading text-3xl font-medium dark:font-normal text-text-primary dark:text-error tracking-tight dark:tracking-[3px] mt-8">NFT NOT FOUND</h1>
        <p className="text-text-muted text-sm dark:text-[10px] mt-2">
          The requested NFT does not exist in the archive.
        </p>
      </div>
    );
  }

  const relatedNfts = MOCK_TRACKS.filter((t) => t.id !== track.id).slice(0, 4);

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
        {/* Left: album art */}
        <TerminalPanel className="rounded-2xl dark:rounded-none">
          <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] rounded-xl dark:rounded-none border border-border flex items-center justify-center text-[10px] text-text-muted font-body -mx-4 -my-4">
            {track.title}
          </div>
        </TerminalPanel>

        {/* Right: data readout */}
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl dark:text-4xl font-medium dark:font-normal text-text-primary dark:text-accent tracking-tight dark:tracking-[3px]">{track.title}</h1>
          <p className="text-text-secondary text-sm mt-1">{track.artist}</p>
          <p className="text-text-muted text-sm dark:text-[10px] leading-relaxed mt-4 mb-6">
            {track.description}
          </p>

          {/* NFT data */}
          <TerminalPanel header="nft data" className="rounded-2xl dark:rounded-none">
            {[
              { key: "Edition", value: track.nft.edition },
              { key: "Token ID", value: track.nft.tokenId },
              { key: "Serial", value: String(track.nft.serialNumber) },
              { key: "Rarity", value: null },
              { key: "Mint Date", value: track.nft.mintDate ?? "—" },
            ].map(({ key, value }) => (
              <div key={key} className="flex justify-between py-2 dark:py-1.5 text-sm dark:text-[10px]">
                <span className="text-text-muted uppercase text-xs dark:text-[9px]">{key}</span>
                {key === "Rarity" ? (
                  <TerminalBadge variant={track.nft.rarity}>
                    {track.nft.rarity.toUpperCase()}
                  </TerminalBadge>
                ) : (
                  <span className="text-text-secondary">{value}</span>
                )}
              </div>
            ))}
          </TerminalPanel>

          {/* Price + mint */}
          <div className="flex items-center justify-between mt-6">
            <span className="text-text-primary dark:text-accent font-heading text-2xl dark:text-3xl font-medium dark:font-normal">
              ℏ {track.nft.price.toLocaleString()}
            </span>
            <TerminalButton variant="accent">
              <span className="dark:hidden">Mint NFT</span>
              <span className="hidden dark:inline">Mint This NFT →</span>
            </TerminalButton>
          </div>

          {/* Attributes */}
          <div className="flex flex-wrap gap-2 mt-6">
            {track.attributes.map((attr) => (
              <div key={attr.trait} className="border border-black/[0.08] dark:border-border px-3 py-2 rounded-xl dark:rounded-none">
                <p className="text-[8px] text-text-muted uppercase tracking-[1px]">{attr.trait}</p>
                <p className="text-[10px] text-text-secondary mt-0.5">{attr.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* More from archive */}
      <div className="mt-16">
        <h2 className="font-heading text-xl text-text-primary dark:text-accent tracking-tight dark:tracking-[3px] font-medium dark:font-normal mb-2">
          <span className="dark:hidden">More from Collection</span>
          <span className="hidden dark:inline">MORE FROM ARCHIVE</span>
        </h2>
        <p className="text-text-muted text-[9px] uppercase tracking-[2px] mb-6">Related tracks</p>

        {/* Mobile: horizontal scroll; lg: grid */}
        <div className="flex gap-4 overflow-x-auto pb-2 lg:overflow-visible lg:grid lg:grid-cols-4 lg:pb-0">
          {relatedNfts.map((nft) => (
            <div key={nft.id} className="min-w-[200px] lg:min-w-0">
              <NFTCard nft={nft} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
