import { cn } from "@/lib/cn";

interface CrewCardProps {
  name: string;
  role: string;
  bio: string;
}

export default function CrewCard({ name, role, bio }: CrewCardProps) {
  return (
    <div
      className={cn(
        // Light: clean white card, modern rounded corners, subtle border + shadow, hover lift
        "rounded-2xl bg-surface border border-border shadow-[--shadow-card] p-6",
        "transition-shadow duration-300 hover:shadow-[--shadow-hover]",
        // Dark: terminal panel — sharp, bordered, no shadow
        "dark:rounded-none dark:border dark:border-border dark:shadow-none dark:p-3.5",
        "dark:transition-none"
      )}
    >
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
