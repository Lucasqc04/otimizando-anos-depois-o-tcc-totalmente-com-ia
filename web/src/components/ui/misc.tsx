import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-lg bg-surface-3/70", className)} aria-hidden {...props} />;
}

export function Tag({ children, className, tone = "neutral" }: { children: ReactNode; className?: string; tone?: "neutral" | "primary" | "reward" | "mint" | "ember" }) {
  const tones = {
    neutral: "bg-surface-2 text-ink-2 border-line",
    primary: "bg-primary-soft text-primary border-transparent",
    reward: "bg-reward-soft text-reward-deep border-transparent",
    mint: "bg-mint-soft text-mint border-transparent",
    ember: "bg-ember-soft text-ember border-transparent",
  };
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-md border px-2 text-[12.5px] font-medium whitespace-nowrap [&_svg]:size-3.5", tones[tone], className)}>
      {children}
    </span>
  );
}

export function EmptyState({ icon, title, description, action, className }: { icon: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-14 text-center", className)}>
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary [&_svg]:size-7">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-[15px] text-ink-3">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Panel({ className, children, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface", className)} {...props}>
      {children}
    </section>
  );
}

export function PanelHeader({ title, action, description }: { title: ReactNode; action?: ReactNode; description?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
      <div>
        <h2 className="text-[17px] font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line-strong bg-surface px-1 font-sans text-[11px] font-semibold text-ink-3">{children}</kbd>;
}
