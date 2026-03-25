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
  const variantStyles: Record<NonNullable<TerminalBadgeProps["variant"]>, string> = {
    default: "border-border text-text-muted",
    common: "border-border text-text-muted",
    rare: "border-accent/30 text-accent/70",
    legendary: "border-accent/40 text-accent",
    cosmic: "border-error/30 text-error",
  };

  return (
    <span
      className={cn(
        "text-[8px] tracking-[1px] uppercase px-2 py-0.5 border inline-block",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export default TerminalBadge;
