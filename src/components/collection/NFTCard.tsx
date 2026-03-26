import Link from "next/link";
import TerminalPanel from "@/components/ui/TerminalPanel";
import type { CollectionNFT } from "@/lib/types";

interface NFTCardProps {
  nft: CollectionNFT;
}

export default function NFTCard({ nft }: NFTCardProps) {
  const visibleTraits = nft.attributes
    .filter((a) => a.value !== "None")
    .slice(0, 3);

  return (
    <Link
      href={`/nft/${nft.serialNumber}`}
      className="group block focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
    >
      <TerminalPanel className="rounded-2xl dark:rounded-none group-hover:shadow-[--shadow-hover] dark:group-hover:shadow-none group-hover:border-border-active transition-all duration-200">
        {/* NFT image */}
        <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] rounded-xl dark:rounded-none border border-border overflow-hidden -mx-4 -mt-4 mb-0">
          <img
            src={nft.image}
            alt={nft.name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Info */}
        <div className="p-3 -mx-4 -mb-4">
          <p className="text-sm dark:text-[11px] text-text-primary dark:text-text-secondary font-medium dark:font-normal font-body truncate">
            {nft.name}
          </p>
          <p className="text-xs dark:text-[9px] text-text-muted mt-0.5">
            #{nft.serialNumber} of 500
          </p>
          <div className="flex gap-1 flex-wrap mt-2">
            {visibleTraits.map((attr) => (
              <span
                key={attr.trait_type}
                className="text-[8px] dark:text-[7px] uppercase tracking-[0.5px] px-1.5 py-0.5 border border-border rounded-full dark:rounded-none text-text-muted truncate max-w-[80px]"
              >
                {attr.value}
              </span>
            ))}
          </div>
        </div>
      </TerminalPanel>
    </Link>
  );
}
