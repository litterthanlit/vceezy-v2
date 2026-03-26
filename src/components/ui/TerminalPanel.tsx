import { cn } from "@/lib/cn";

interface TerminalPanelProps {
  header?: string;
  className?: string;
  children: React.ReactNode;
  as?: "div" | "section";
}

export function TerminalPanel({
  header,
  className,
  children,
  as: Tag = "div",
}: TerminalPanelProps) {
  return (
    <Tag
      className={cn(
        "border border-border bg-surface",
        "rounded-[--radius-panel] shadow-[--shadow-card]",
        className
      )}
    >
      {header && (
        <div className="border-b border-border px-4 py-3">
          <span className="dark:inline hidden text-text-muted">› </span>
          <span className="text-[11px] dark:text-[9px] uppercase tracking-[2px] dark:tracking-[3px] text-text-muted font-heading">
            {header}
          </span>
        </div>
      )}
      <div className="p-4">{children}</div>
    </Tag>
  );
}

export default TerminalPanel;
