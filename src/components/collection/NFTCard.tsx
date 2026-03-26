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
    <Link href={`/nft/${nft.id}`} className="group block focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2">
      <TerminalPanel className="rounded-2xl dark:rounded-none group-hover:shadow-[--shadow-hover] dark:group-hover:shadow-none group-hover:border-border-active transition-all duration-200">
        {/* Album art placeholder */}
        <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] rounded-xl dark:rounded-none border border-border flex items-center justify-center text-[8px] text-text-muted font-body -mx-4 -mt-4 mb-0">
          {abbreviated}
        </div>

        {/* Info */}
        <div className="p-3 -mx-4 -mb-4">
          <p className="text-sm dark:text-[11px] text-text-primary dark:text-text-secondary font-medium dark:font-normal font-body truncate">{nft.title}</p>
          <p className="text-xs dark:text-[9px] text-text-muted mt-0.5">{nft.artist}</p>
          <div className="flex justify-between items-center mt-2">
            <span className="text-sm dark:text-[10px] text-text-primary dark:text-accent font-mono font-normal tabular-nums">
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
