import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cn("shrink-0", className)} aria-hidden>
      <rect width="64" height="64" rx="17" fill="var(--primary)" />
      <path d="M36.5 9 17 36h12.5L26 55l21-29H34.5L36.5 9Z" fill="#FFD21F" />
    </svg>
  );
}

export function Logo({ to = "/", className, compact }: { to?: string; className?: string; compact?: boolean }) {
  return (
    <Link to={to} className={cn("group inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="HastyDEV, página inicial">
      <LogoMark size={compact ? 30 : 34} className="transition-transform duration-300 group-hover:-rotate-6" />
      {!compact && (
        <span className="display text-[19px] leading-none tracking-[-0.04em]">
          Hasty<span className="text-primary">DEV</span>
        </span>
      )}
    </Link>
  );
}
