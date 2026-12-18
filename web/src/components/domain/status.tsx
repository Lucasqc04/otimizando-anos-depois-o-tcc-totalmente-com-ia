import { CalendarClock, Hourglass } from "lucide-react";
import { DIFFICULTY, STATUS } from "@/lib/constants";
import { deadlineInfo } from "@/lib/format";
import type { Difficulty, ProjectStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  const s = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-semibold",
        s.tone === "open" && "bg-mint-soft text-mint",
        s.tone === "review" && "bg-ember-soft text-ember",
        s.tone === "closed" && "bg-surface-2 text-ink-3",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full bg-current", s.tone === "open" && "animate-pulse")} aria-hidden />
      {s.label}
    </span>
  );
}

/** Três barras: quantas estão preenchidas diz a dificuldade. */
export function DifficultyMeter({ difficulty, showLabel = true }: { difficulty: Difficulty; showLabel?: boolean }) {
  const d = DIFFICULTY[difficulty];
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2" title={`Dificuldade: ${d.label}`}>
      <span className="flex items-end gap-[3px]" aria-hidden>
        {[1, 2, 3].map((bar) => (
          <span key={bar} className={cn("w-[4px] rounded-sm", bar <= d.bars ? "bg-primary" : "bg-surface-3")} style={{ height: 5 + bar * 3 }} />
        ))}
      </span>
      {showLabel ? d.label : <span className="sr-only">{d.label}</span>}
    </span>
  );
}

export function DeadlineLabel({ deadline, status, className }: { deadline: string; status: ProjectStatus; className?: string }) {
  if (status === "closed") return null;
  const info = deadlineInfo(deadline);
  const Icon = info.urgent ? Hourglass : CalendarClock;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium", info.urgent ? "text-ember" : "text-ink-3", className)}>
      <Icon className="size-3.5" aria-hidden />
      {info.label}
    </span>
  );
}
