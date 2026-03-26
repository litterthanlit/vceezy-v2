import { cn } from "@/lib/cn";

interface NoiseSeparatorProps {
  className?: string;
}

export default function NoiseSeparator({ className }: NoiseSeparatorProps) {
  return (
    <div className={cn("py-4", className)} aria-hidden="true">
      {/* Light mode: clean horizontal rule */}
      <hr className="border-0 border-t border-border dark:hidden" />
      {/* Dark mode: ASCII block noise */}
      <div className="hidden dark:block text-center text-[10px] tracking-[2px] text-accent/[0.06] select-none overflow-hidden">
        ░░▒▒▓▓████▓▓▒▒░░░░▒▒▓▓████▓▓▒▒░░░░▒▒▓▓████▓▓▒▒░░
      </div>
    </div>
  );
}
