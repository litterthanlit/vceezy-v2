import { cn } from "@/lib/cn";

const STEPS = [
  { num: "01", name: "Foundation — Drums", label: "base layer" },
  { num: "02", name: "The Voice Arrives — Vocals", label: "+ vocals" },
  { num: "03", name: "The Groove Takes Shape — Guitars", label: "+ guitars" },
  { num: "04", name: "Full Energy Unlocks — Full Stack", label: "complete" },
];

export default function StemFlow() {
  return (
    <div className={cn("flex flex-col my-4 gap-2 dark:gap-0")}>
      {STEPS.map((step, i) => (
        <div key={step.num} className="relative">
          {/* Connecting line between steps (light mode only) */}
          {i < STEPS.length - 1 && (
            <div
              className="absolute left-[26px] top-full w-px h-2 bg-border dark:hidden z-10"
              aria-hidden="true"
            />
          )}
          <div
            className={cn(
              // Light: rounded card with soft background
              "flex items-center gap-3 px-4 py-3",
              "rounded-[--radius-button] bg-accent-soft",
              // Dark: sharp bordered row
              "dark:rounded-none dark:bg-transparent dark:border dark:border-border dark:px-3.5 dark:py-2.5"
            )}
          >
            <span
              className={cn(
                "text-sm font-medium text-text-muted tabular-nums min-w-[20px]",
                "dark:text-[9px] dark:font-normal dark:min-w-[16px]"
              )}
            >
              {step.num}
            </span>
            <span
              className={cn(
                "text-sm text-text-secondary flex-1",
                "dark:text-[10px]"
              )}
            >
              {step.name}
            </span>
            <span
              className={cn(
                "text-[13px] text-text-muted",
                "dark:text-[9px] dark:uppercase dark:tracking-[1px]"
              )}
            >
              {step.label}
            </span>
          </div>
          {/* Dark mode arrow connector */}
          {i < STEPS.length - 1 && (
            <div className="hidden dark:block text-center text-accent/10 text-[10px] py-0.5">
              ↓
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
