import Link from "next/link";
import TerminalPanel from "@/components/ui/TerminalPanel";
import TerminalBadge from "@/components/ui/TerminalBadge";
import { cn } from "@/lib/cn";
import type { MusicNFT } from "@/lib/types";

interface NFTCardProps {
  nft: MusicNFT;
}

export default function NFTCard({ nft }: NFTCardProps) {
  const abbreviated =
    nft.title.length > 18 ? nft.title.slice(0, 16) + "…" : nft.title;

  return (
    <Link href={`/nft/${nft.id}`} className="block focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2">
      <TerminalPanel className="hover:border-border-active transition-colors">
        {/* Album art placeholder */}
        <div className="aspect-square bg-accent/[0.03] border border-border flex items-center justify-center text-[8px] text-text-muted font-body -mx-4 -mt-4 mb-0">
          {abbreviated}
        </div>

        {/* Info */}
        <div className="p-3 -mx-4 -mb-4">
          <p className="text-[11px] text-text-secondary font-body truncate">{nft.title}</p>
          <p className="text-[9px] text-text-muted mt-0.5">{nft.artist}</p>
          <div className="flex justify-between items-center mt-2">
            <span className="text-[10px] text-accent tabular-nums font-body">
              ℏ {nft.nft.price.toLocaleString()}
            </span>
            <TerminalBadge variant={nft.nft.rarity}>
              {nft.nft.rarity.toUpperCase()}
            </TerminalBadge>
          </div>
        </div>
      </TerminalPanel>
    </Link>
  );
}
