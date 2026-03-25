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
    <Tag className={cn("border border-border", className)}>
      {header && (
        <div className="border-b border-border px-4 py-3">
          <span className="text-text-muted">› </span>
          <span className="text-[9px] uppercase tracking-[3px] text-text-muted">
            {header}
          </span>
        </div>
      )}
      <div className="p-4">{children}</div>
    </Tag>
  );
}

export default TerminalPanel;
