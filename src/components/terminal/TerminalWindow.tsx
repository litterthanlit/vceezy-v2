import { cn } from "@/lib/cn";

interface TerminalWindowProps {
  title: string;
  children: React.ReactNode;
  onClose?: () => void;
  variant?: "primary" | "inner";
  className?: string;
}

export default function TerminalWindow({
  title,
  children,
  onClose,
  variant = "primary",
  className,
}: TerminalWindowProps) {
  const isPrimary = variant === "primary";

  return (
    <div
      className={cn(
        "border",
        isPrimary
          ? "border-accent/25 bg-bg/80 backdrop-blur-sm"
          : "border-accent/15 bg-accent/[0.02]",
        className
      )}
    >
      {/* Title bar */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-2 border-b",
          isPrimary
            ? "bg-accent/[0.06] border-accent/25"
            : "bg-accent/[0.04] border-accent/15"
        )}
      >
        {/* Window controls */}
        <div className="flex gap-1.5">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="w-2.5 h-2.5 border border-accent/50 hover:bg-accent/40 transition-colors cursor-pointer"
              aria-label="Close window"
            />
          ) : (
            <div className="w-2.5 h-2.5 border border-accent/30" />
          )}
          <div className="w-2.5 h-2.5 border border-accent/20" />
          <div className="w-2.5 h-2.5 border border-accent/20" />
        </div>

        {/* Title */}
        <span
          className={cn(
            "font-mono text-xs tracking-wide",
            isPrimary ? "text-accent/70" : "text-accent/50"
          )}
        >
          {title}
        </span>

        {/* Right-side decoration */}
        <span className="ml-auto font-mono text-[10px] text-accent/20 hidden sm:block">
          ■
        </span>
      </div>

      {/* Content */}
      <div className={cn("p-4 sm:p-6", isPrimary && "p-5 sm:p-8")}>
        {children}
      </div>
    </div>
  );
}
