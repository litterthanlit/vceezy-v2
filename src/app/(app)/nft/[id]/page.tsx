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
      <div className="pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <Link
          href="/collection"
          className="text-[9px] text-text-muted uppercase tracking-[2px] hover:text-text-secondary mb-8 inline-block"
        >
          ← Back to Archive
        </Link>
        <h1 className="font-heading text-3xl text-error tracking-[3px] mt-8">NFT NOT FOUND</h1>
        <p className="text-text-muted text-[10px] mt-2">
          The requested NFT does not exist in the archive.
        </p>
      </div>
    );
  }

  const relatedNfts = MOCK_TRACKS.filter((t) => t.id !== track.id).slice(0, 4);

  return (
    <div className="pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      {/* Back link */}
      <Link
        href="/collection"
        className="text-[9px] text-text-muted uppercase tracking-[2px] hover:text-text-secondary mb-8 inline-block"
      >
        ← Back to Archive
      </Link>

      {/* Main 2-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-4">
        {/* Left: album art */}
        <TerminalPanel>
          <div className="aspect-square bg-accent/[0.03] border border-border flex items-center justify-center text-[10px] text-text-muted font-body -mx-4 -my-4">
            {track.title}
          </div>
        </TerminalPanel>

        {/* Right: data readout */}
        <div>
          <h1 className="font-heading text-4xl text-accent tracking-[3px]">{track.title}</h1>
          <p className="text-text-secondary text-sm mt-1">{track.artist}</p>
          <p className="text-text-muted text-[10px] leading-relaxed mt-4 mb-6">
            {track.description}
          </p>

          {/* NFT data */}
          <TerminalPanel header="nft data">
            {[
              { key: "Edition", value: track.nft.edition },
              { key: "Token ID", value: track.nft.tokenId },
              { key: "Serial", value: String(track.nft.serialNumber) },
              { key: "Rarity", value: null },
              { key: "Mint Date", value: track.nft.mintDate ?? "—" },
            ].map(({ key, value }) => (
              <div key={key} className="flex justify-between py-1.5 text-[10px]">
                <span className="text-text-muted uppercase text-[9px]">{key}</span>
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
            <span className="text-accent font-heading text-3xl">
              ℏ {track.nft.price.toLocaleString()}
            </span>
            <TerminalButton variant="accent">Mint This NFT →</TerminalButton>
          </div>

          {/* Attributes */}
          <div className="flex flex-wrap gap-2 mt-6">
            {track.attributes.map((attr) => (
              <div key={attr.trait} className="border border-border px-3 py-2">
                <p className="text-[8px] text-text-muted uppercase tracking-[1px]">{attr.trait}</p>
                <p className="text-[10px] text-text-secondary mt-0.5">{attr.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* More from archive */}
      <div className="mt-16">
        <h2 className="font-heading text-xl text-accent tracking-[3px] mb-2">MORE FROM ARCHIVE</h2>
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
