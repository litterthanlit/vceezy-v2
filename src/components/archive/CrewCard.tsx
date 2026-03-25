import { cn } from "@/lib/cn";

interface CrewCardProps {
  name: string;
  role: string;
  bio: string;
}

export default function CrewCard({ name, role, bio }: CrewCardProps) {
  return (
    <div className={cn("border border-border p-3.5")}>
      <div className="text-[11px] text-accent mb-0.5 font-body">{name}</div>
      <div className="text-[9px] text-text-muted uppercase tracking-[1px] mb-2 font-body">
        {role}
      </div>
      <div className="text-[10px] text-text-secondary leading-relaxed opacity-70 font-body">
        {bio}
      </div>
    </div>
  );
}
