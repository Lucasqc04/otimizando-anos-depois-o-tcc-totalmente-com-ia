import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Faixa compacta de indicadores: uma linha só, dividida, em vez de vários cartões grandes. */
export function StatStrip({ items, className }: { items: { label: string; value: ReactNode; icon: ReactNode; hint?: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]", className)}>
      {items.map((item) => (
        <div key={item.label} className="-mb-px -ml-px border-b border-l border-line px-5 py-4">
          <dt className="flex items-center gap-1.5 text-[13px] text-ink-3 [&_svg]:size-3.5">
            {item.icon}
            {item.label}
          </dt>
          <dd className="numeral mt-1.5 text-[26px] leading-none font-semibold">{item.value}</dd>
          {item.hint && <p className="mt-1.5 text-xs text-ink-3">{item.hint}</p>}
        </div>
      ))}
    </dl>
  );
}

/** Barras dos últimos 7 dias de XP. */
export function WeekChart({ week }: { week: { date: string; xp: number }[] }) {
  const max = Math.max(10, ...week.map((d) => d.xp));
  const total = week.reduce((sum, d) => sum + d.xp, 0);
  const days = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  return (
    <figure>
      <div className="flex h-32 items-end gap-2" role="img" aria-label={`XP nos últimos 7 dias: ${total} no total`}>
        {week.map((d, i) => {
          const date = new Date(`${d.date}T12:00:00`);
          const isToday = i === week.length - 1;
          return (
            <div key={d.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className={cn("numeral text-[11px] font-semibold text-ink-3 opacity-0 transition-opacity group-hover:opacity-100", d.xp > 0 && isToday && "opacity-100")}>{d.xp}</span>
              <div
                className={cn("w-full max-w-9 rounded-md transition-[height] duration-700", d.xp > 0 ? (isToday ? "bg-reward" : "bg-reward/45") : "bg-surface-3")}
                style={{ height: `${Math.max(6, (d.xp / max) * 100)}%` }}
              />
              <span className={cn("text-[11.5px]", isToday ? "font-semibold text-ink" : "text-ink-3")}>{isToday ? "hoje" : days[date.getDay()]}</span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-3 text-[13px] text-ink-3">
        <span className="numeral font-semibold text-ink-2">{total} XP</span> nos últimos 7 dias
      </figcaption>
    </figure>
  );
}
