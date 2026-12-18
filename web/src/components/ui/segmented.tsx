import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  className?: string;
  label: string;
}

/** Grupo de opções exclusivas (role=radiogroup), navegável por teclado. */
export function Segmented<T extends string>({ value, onChange, options, className, label }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex rounded-xl bg-surface-2 p-1", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => {
              const i = options.findIndex((o) => o.value === value);
              if (e.key === "ArrowRight") onChange(options[(i + 1) % options.length].value);
              if (e.key === "ArrowLeft") onChange(options[(i - 1 + options.length) % options.length].value);
            }}
            tabIndex={active ? 0 : -1}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors",
              active ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-ink-3 hover:text-ink",
            )}
          >
            {option.label}
            {option.count !== undefined && <span className={cn("text-xs", active ? "text-primary" : "text-ink-3")}>{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
