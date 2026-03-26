import { cn } from "@/lib/cn";

interface CrewCardProps {
  name: string;
  role: string;
  bio: string;
  image?: string;
}

export default function CrewCard({ name, role, bio, image }: CrewCardProps) {
  return (
    <div
      className={cn(
        // Light: matches "What is VCEEZY" cards — white, rounded-3xl, subtle border
        "rounded-3xl bg-white border border-black/[0.04] shadow-[--shadow-card] p-8 h-full flex flex-col",
        "transition-shadow duration-300 hover:shadow-[--shadow-hover]",
        // Dark: terminal panel — sharp, bordered, no shadow
        "dark:rounded-none dark:border dark:border-border dark:shadow-none dark:p-3.5",
        "dark:transition-none"
      )}
    >
      {/* Avatar */}
      {image && (
        <div className="w-20 h-20 rounded-2xl dark:rounded-none overflow-hidden mb-4 shrink-0">
          <img src={image} alt={name} className="w-full h-full object-cover" />
        </div>
      )}
      {/* Name */}
      <div
        className={cn(
          "text-base font-semibold text-text-primary mb-0.5 font-body",
          "dark:text-[11px] dark:font-normal dark:text-accent"
        )}
      >
        {name}
      </div>
      {/* Role */}
      <div
        className={cn(
          "text-sm text-text-muted mb-3 font-body",
          "dark:text-[9px] dark:uppercase dark:tracking-[1px] dark:mb-2"
        )}
      >
        {role}
      </div>
      {/* Bio */}
      <div
        className={cn(
          "text-sm text-text-secondary leading-relaxed font-body",
          "dark:text-[10px] dark:opacity-70"
        )}
      >
        {bio}
      </div>
    </div>
  );
}
