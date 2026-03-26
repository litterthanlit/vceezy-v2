"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import TerminalPanel from "@/components/ui/TerminalPanel";
import { getCollectionInfo, getV1SerialInfo, VCEEZY_V1_TOKEN_ID } from "@/lib/hedera";

const fadeUp = {
  initial: { opacity: 0, y: 20, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { type: "spring" as const, stiffness: 80, damping: 30 },
};

export default function GenericNFTDetailPage() {
  const params = useParams();
  const tokenId = typeof params.id === "string" ? params.id : "";
  const serial = Number(typeof params.serial === "string" ? params.serial : "0");

  const collectionInfo = getCollectionInfo(tokenId);

  // For V1 main token, resolve serial to specific design
  let name = collectionInfo?.name ?? "Unknown NFT";
  let image = collectionInfo?.image ?? "";
  const totalSupply = collectionInfo?.totalSupply ?? 1;

  if (tokenId === VCEEZY_V1_TOKEN_ID) {
    const v1Info = getV1SerialInfo(serial);
    if (v1Info) {
      name = v1Info.title;
      image = v1Info.image;
    }
  }

  const hashscanUrl = `https://hashscan.io/mainnet/token/${tokenId}/${serial}`;

  if (!collectionInfo) {
    return (
      <div className="pt-20 pb-16 px-6 sm:px-8 max-w-6xl mx-auto">
        <Link
          href="/collection"
          className="text-sm text-text-muted uppercase tracking-[2px] hover:text-text-primary mb-8 inline-block"
        >
          ← Back to Collection
        </Link>
        <h1 className="font-heading text-3xl font-medium text-text-primary tracking-tight mt-8">
          NFT Not Found
        </h1>
        <p className="text-text-muted text-sm mt-2">
          Token {tokenId} serial #{serial} is not recognized.
        </p>
      </div>
    );
  }

  return (
    <div className="pt-20 pb-16 px-6 sm:px-8 max-w-6xl mx-auto">
      <motion.div {...fadeUp}>
        <Link
          href="/collection"
          className="text-sm text-text-muted uppercase tracking-[2px] hover:text-text-primary mb-8 inline-block"
        >
          ← Back to Collection
        </Link>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-4">
        {/* Left: NFT image */}
        <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.05 }}>
          <TerminalPanel className="rounded-2xl dark:rounded-none">
            <div className="aspect-square bg-accent-soft dark:bg-accent/[0.03] rounded-xl dark:rounded-none border border-border overflow-hidden -mx-4 -my-4">
              {image ? (
                <img src={image} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-text-muted text-sm">
                  No image available
                </div>
              )}
            </div>
          </TerminalPanel>
        </motion.div>

        {/* Right: data */}
        <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }}>
          <h1 className="font-heading text-3xl sm:text-4xl font-medium text-text-primary tracking-tight">
            {name}
          </h1>
          <p className="text-text-secondary text-sm mt-1">{collectionInfo.name}</p>

          <TerminalPanel header="nft data" className="rounded-2xl dark:rounded-none mt-6">
            {[
              { key: "Token ID", value: tokenId },
              { key: "Serial", value: `#${serial} of ${totalSupply}` },
              { key: "Collection", value: collectionInfo.name },
            ].map(({ key, value }) => (
              <div key={key} className="flex justify-between py-2 text-sm">
                <span className="text-text-muted uppercase text-xs">{key}</span>
                <span className="text-text-secondary font-mono text-xs">{value}</span>
              </div>
            ))}
          </TerminalPanel>

          <div className="flex gap-3 mt-6">
            <a
              href={hashscanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-body text-[13px] uppercase tracking-[1px] px-5 py-2.5 rounded-full bg-accent text-white hover:bg-accent/90 transition-all duration-150"
            >
              View on HashScan →
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
