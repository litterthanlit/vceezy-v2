import { memo } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";

interface CrewCardProps {
  name: string;
  role: string;
  bio: string;
  image?: string;
  darkImage?: string;
}

function CrewCard({ name, role, bio, image, darkImage }: CrewCardProps) {
  return (
    <div
      className={cn(
        // Light: matches "What is VCEEZY" cards — white, rounded-3xl, subtle border
        "rounded-3xl bg-(--color-surface) border border-(--color-border) shadow-(--shadow-card) p-8 h-full flex flex-col",
        "transition-shadow duration-300 hover:shadow-(--shadow-hover)",
        // Dark: classified dossier — accent line at top, clean terminal feel
        "dark:rounded-none dark:bg-transparent dark:border-border dark:border-t-accent/30 dark:shadow-none dark:p-5",
        "dark:transition-none"
      )}
    >
      {/* Avatar */}
      {(image || darkImage) && (
        <div className="w-20 h-20 rounded-2xl dark:rounded-none overflow-hidden mb-4 shrink-0 relative">
          {darkImage && (
            <Image src={darkImage} alt={name} fill className="hidden dark:block object-cover" sizes="80px" />
          )}
          {image && (
            <Image src={image} alt={name} fill className={`object-cover ${darkImage ? "dark:hidden" : ""}`} sizes="80px" />
          )}
        </div>
      )}

      {/* Name */}
      <div className={cn(
        "text-base font-semibold text-text-primary mb-0.5 font-body",
        "dark:text-sm dark:font-normal dark:font-mono dark:mb-1"
      )}>
        <span className="hidden dark:inline text-text-muted text-xs tracking-wide uppercase mr-1.5">
          Operative:
        </span>
        <span className="dark:text-accent">{name}</span>
      </div>

      {/* Role */}
      <div className={cn(
        "text-sm text-text-muted mb-3 font-body",
        "dark:font-mono dark:text-text-secondary dark:text-xs dark:tracking-wide dark:uppercase dark:mb-3"
      )}>
        <span className="hidden dark:inline">Role: </span>
        {role}
      </div>

      {/* Bio */}
      <div className={cn(
        "text-sm text-text-secondary leading-relaxed font-body",
        "dark:text-sm dark:text-text-secondary dark:leading-relaxed dark:font-mono"
      )}>
        {bio}
      </div>
    </div>
  );
}

export default memo(CrewCard);
