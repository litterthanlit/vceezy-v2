import { cn } from "@/lib/cn";
import Link from "next/link";

export default function Footer() {
  return (
    <footer
      className={cn(
        "w-full px-6 sm:px-8 py-8 border-t",
        "border-black/[0.04] dark:border-border",
        "bg-[--color-bg]"
      )}
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-[--color-text-muted] dark:text-[9px] dark:uppercase dark:tracking-[2px]">
          &copy; 2025 VCEEZY. All rights reserved
        </p>
        <div className="flex items-center gap-6">
          <Link
            href="https://discord.gg/mTTGvTYKaQ"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[--color-text-muted] hover:text-[--color-text-primary] dark:text-[9px] dark:uppercase dark:tracking-[2px] transition-colors duration-150"
          >
            Discord
          </Link>
          <Link
            href="https://x.com/VceezyNFT"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[--color-text-muted] hover:text-[--color-text-primary] dark:text-[9px] dark:uppercase dark:tracking-[2px] transition-colors duration-150"
          >
            X
          </Link>
        </div>
      </div>
    </footer>
  );
}
