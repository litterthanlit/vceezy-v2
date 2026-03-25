import { cn } from "@/lib/cn";

interface NoiseSeparatorProps {
  className?: string;
}

export default function NoiseSeparator({ className }: NoiseSeparatorProps) {
  return (
    <div
      className={cn(
        "text-center py-4 text-[10px] tracking-[2px] text-accent/[0.06] select-none overflow-hidden",
        className
      )}
      aria-hidden="true"
    >
      ░░▒▒▓▓████▓▓▒▒░░░░▒▒▓▓████▓▓▒▒░░░░▒▒▓▓████▓▓▒▒░░
    </div>
  );
}
