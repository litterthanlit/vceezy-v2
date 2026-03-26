import { cn } from "@/lib/cn";

interface TerminalBadgeProps {
  variant?: "default" | "cosmic" | "legendary" | "rare" | "common";
  children: React.ReactNode;
  className?: string;
}

export function TerminalBadge({
  variant = "default",
  children,
  className,
}: TerminalBadgeProps) {
  const lightVariants: Record<NonNullable<TerminalBadgeProps["variant"]>, string> = {
    default: "bg-zinc-100 text-zinc-500 dark:bg-transparent dark:border-border dark:text-text-muted",
    common: "bg-zinc-100 text-zinc-500 dark:bg-transparent dark:border-border dark:text-text-muted",
    rare: "bg-emerald-50 text-emerald-700 dark:bg-transparent dark:border-accent/30 dark:text-accent/70",
    legendary: "bg-amber-50 text-amber-700 dark:bg-transparent dark:border-accent/40 dark:text-accent",
    cosmic: "bg-rose-50 text-rose-600 dark:bg-transparent dark:border-error/30 dark:text-error",
  };

  return (
    <span
      className={cn(
        "text-[10px] dark:text-[8px] tracking-[1px] uppercase px-2.5 py-0.5 inline-block font-medium",
        "rounded-[--radius-badge] dark:border",
        lightVariants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export default TerminalBadge;
