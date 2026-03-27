import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
import TerminalPanel from "@/components/ui/TerminalPanel";
import type { CollectionNFT } from "@/lib/types";
import { VCEEZY_V2_TOKEN_ID } from "@/lib/hedera";

interface NFTCardProps {
  nft: CollectionNFT;
  isOwned?: boolean;
}

function NFTCard({ nft, isOwned }: NFTCardProps) {
  const visibleTraits = nft.attributes
    .filter((a) => a.value !== "None")
    .slice(0, 3);

  // V2 NFTs use the original detail page, everything else uses generic route
  const isV2 = nft.tokenId === VCEEZY_V2_TOKEN_ID;
  const href = isV2
    ? `/nft/${nft.serialNumber}`
    : `/nft/${encodeURIComponent(nft.tokenId)}/${nft.serialNumber}`;

  const content = (
    <TerminalPanel
      className={`rounded-2xl dark:rounded-none group-hover:shadow-[--shadow-hover] dark:group-hover:shadow-none group-hover:border-border-active transition-all duration-200 ${
        isOwned ? "shadow-[0_0_16px_rgba(0,255,65,0.12)] dark:shadow-[0_0_16px_rgba(0,255,65,0.15)]" : ""
      }`}
    >
      {/* NFT image */}
      <div className="relative aspect-square bg-accent-soft dark:bg-accent/[0.03] rounded-xl dark:rounded-none border border-border overflow-hidden -mx-4 -mt-4 mb-0">
        <Image
          src={nft.image}
          alt={nft.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover"
        />
        {isOwned && (
          <span className="absolute top-2 right-2 w-5 h-5 flex items-center justify-center rounded-full bg-[#22c55e] dark:bg-[#85FF89]" aria-label="Owned">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <path d="M2 5.5L4 7.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-[#0c0c0f]" />
            </svg>
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-3 -mx-4 -mb-4">
        <p className="text-sm dark:text-sm text-text-primary dark:text-text-secondary font-medium dark:font-normal font-body truncate">
          {nft.name}
        </p>
        <p className="text-xs dark:text-sm text-text-muted mt-0.5">
          {nft.description || `#${nft.serialNumber} of 500`}
        </p>
        <div className="flex gap-1 flex-wrap mt-2">
          {visibleTraits.map((attr) => (
            <span
              key={attr.trait_type}
              className="text-[8px] dark:text-xs uppercase tracking-[0.5px] px-1.5 py-0.5 border border-border rounded-full dark:rounded-none text-text-muted truncate max-w-[80px]"
            >
              {attr.value}
            </span>
          ))}
        </div>
      </div>
    </TerminalPanel>
  );

  return (
    <Link
      href={href}
      className="group block focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2"
    >
      {content}
    </Link>
  );
}

export default memo(NFTCard);
