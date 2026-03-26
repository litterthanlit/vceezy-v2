"use client";

import { usePlayer } from "@/hooks/usePlayer";
import { TerminalPanel } from "@/components/ui/TerminalPanel";
import { TerminalBadge } from "@/components/ui/TerminalBadge";
import { TerminalButton } from "@/components/ui/TerminalButton";
import { cn } from "@/lib/cn";

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function Row({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex justify-between py-1 text-[12px] dark:text-[10px]", className)}>
      <span className="text-text-muted text-[11px] dark:text-[9px] dark:uppercase">{label}</span>
      <span className="text-text-secondary tabular-nums">{children}</span>
    </div>
  );
}

export default function MetadataPanel() {
  const { currentTrack } = usePlayer();

  if (!currentTrack) {
    return (
      <div className="p-4">
        <span className="text-text-muted text-xs dark:text-[9px] dark:tracking-[2px] dark:uppercase">
          <span className="dark:hidden">No track selected</span>
          <span className="hidden dark:inline">no track selected</span>
        </span>
      </div>
    );
  }

  const { nft } = currentTrack;

  return (
    <div className="flex flex-col gap-3 dark:gap-0 p-3 dark:p-0">
      {/* NFT Data */}
      <TerminalPanel header="nft data">
        <Row label="Token">{nft.tokenId}</Row>
        <Row label="Serial">#{nft.serialNumber}</Row>
        <Row label="Edition">{nft.edition}</Row>
        <div className="flex justify-between py-1 text-[12px] dark:text-[10px]">
          <span className="text-text-muted text-[11px] dark:text-[9px] dark:uppercase">Rarity</span>
          <TerminalBadge variant={nft.rarity}>{nft.rarity}</TerminalBadge>
        </div>
      </TerminalPanel>

      {/* Track Info */}
      <TerminalPanel header="track info">
        <Row label="BPM">{currentTrack.bpm}</Row>
        <Row label="Genre">{currentTrack.genre}</Row>
        <Row label="Duration">{formatTime(currentTrack.duration)}</Row>
      </TerminalPanel>

      {/* Ownership */}
      <TerminalPanel header="ownership">
        <Row label="Price">
          <span className="text-text-primary font-medium dark:text-accent dark:font-normal">
            ℏ {nft.price.toLocaleString()}
          </span>
        </Row>
        <Row label="Owner">{nft.owner || "Unclaimed"}</Row>
        <Row label="Minted">{nft.mintDate || "TBA"}</Row>
      </TerminalPanel>

      {/* Attributes */}
      <TerminalPanel header="attributes">
        {currentTrack.attributes.map((attr) => (
          <Row key={attr.trait} label={attr.trait}>
            {attr.value}
          </Row>
        ))}
      </TerminalPanel>

      {/* Mint Button */}
      <div className="p-4">
        <TerminalButton variant="accent" className="w-full">
          <span className="dark:hidden">Mint NFT</span>
          <span className="hidden dark:inline">mint nft →</span>
        </TerminalButton>
      </div>
    </div>
  );
}
