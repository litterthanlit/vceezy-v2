import { cn } from "@/lib/cn";

interface StatusTextProps {
  children: React.ReactNode;
  cursor?: boolean;
  className?: string;
}

export function StatusText({
  children,
  cursor = false,
  className,
}: StatusTextProps) {
  return (
    <span
      className={cn(
        "text-text-muted text-[11px] dark:text-[9px] tracking-[1px] dark:tracking-[2px] uppercase",
        className
      )}
    >
      {children}
      {cursor && <span className="blink">_</span>}
    </span>
  );
}

export default StatusText;
