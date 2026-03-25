import { cn } from "@/lib/cn";

const STEPS = [
  { num: "01", name: "Foundation — Drums", label: "base layer" },
  { num: "02", name: "The Voice Arrives — Vocals", label: "+ vocals" },
  { num: "03", name: "The Groove Takes Shape — Guitars", label: "+ guitars" },
  { num: "04", name: "Full Energy Unlocks — Full Stack", label: "complete" },
];

export default function StemFlow() {
  return (
    <div className={cn("flex flex-col gap-0 my-4")}>
      {STEPS.map((step, i) => (
        <div key={step.num}>
          <div className="flex items-center gap-3 px-3.5 py-2.5 border border-border">
            <span className="text-[9px] text-text-muted tabular-nums min-w-[16px]">
              {step.num}
            </span>
            <span className="text-[10px] text-text-secondary flex-1">
              {step.name}
            </span>
            <span className="text-[9px] text-text-muted uppercase tracking-[1px]">
              {step.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className="text-center text-accent/10 text-[10px] py-0.5">
              ↓
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
