import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

/** Anel de progresso de nível. O número do nível fica no centro em Unbounded. */
export function LevelRing({ level, current, needed, size = 64, className }: { level: number; current: number; needed: number; size?: number; className?: string }) {
  const stroke = Math.max(4, size * 0.09);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = needed > 0 ? Math.min(current / needed, 1) : 0;
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }} role="img" aria-label={`Nível ${level}, ${Math.round(pct * 100)}% para o próximo`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--reward)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.2,0.8,0.2,1)" }}
        />
      </svg>
      <span className="numeral absolute inset-0 grid place-items-center font-semibold" style={{ fontSize: size * 0.34 }}>
        {level}
      </span>
    </div>
  );
}

export function XpBar({ current, needed, className, hideLabel }: { current: number; needed: number; className?: string; hideLabel?: boolean }) {
  const pct = needed > 0 ? Math.min((current / needed) * 100, 100) : 0;
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={current} aria-valuemin={0} aria-valuemax={needed} aria-label="Progresso de XP">
        <div className="h-full rounded-full bg-reward transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
      {!hideLabel && (
        <p className="text-xs text-ink-3">
          <span className="font-semibold text-ink-2">{formatNumber(current)}</span> de {formatNumber(needed)} XP para o próximo nível
        </p>
      )}
    </div>
  );
}

export function LevelPill({ level, title, className }: { level: number; title?: string; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-md bg-reward-soft px-2 text-[12.5px] font-semibold text-reward-deep", className)}>
      <span className="numeral">Nv {level}</span>
      {title && <span className="font-medium opacity-80">{title}</span>}
    </span>
  );
}
