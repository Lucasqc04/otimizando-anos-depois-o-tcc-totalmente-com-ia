import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface TagInputProps {
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  max?: number;
  invalid?: boolean;
  describedBy?: string;
}

/** Campo de etiquetas: Enter ou vírgula adiciona, Backspace remove a última, sugestões filtradas. */
export function TagInput({ id, value, onChange, suggestions = [], placeholder, max = 10, invalid, describedBy }: TagInputProps) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const filtered = useMemo(() => {
    const lower = value.map((v) => v.toLowerCase());
    return suggestions
      .filter((s) => !lower.includes(s.toLowerCase()) && s.toLowerCase().includes(draft.trim().toLowerCase()))
      .slice(0, 8);
  }, [suggestions, value, draft]);

  const add = (raw: string) => {
    const tag = raw.trim().replace(/,$/, "").slice(0, 30);
    if (!tag || value.length >= max || value.some((v) => v.toLowerCase() === tag.toLowerCase())) return;
    onChange([...value, tag]);
    setDraft("");
    setActive(0);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(focused && filtered[active] && draft ? filtered[active] : draft);
    } else if (e.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    }
  };

  const showList = focused && filtered.length > 0 && value.length < max;

  return (
    <div className="relative">
      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "flex min-h-11 w-full cursor-text flex-wrap items-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-2 py-1.5 transition-[border,box-shadow] focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15",
          invalid && "border-danger focus-within:ring-danger/15",
        )}
      >
        {value.map((tag) => (
          <span key={tag} className="inline-flex h-7 items-center gap-1 rounded-md bg-primary-soft pr-1 pl-2.5 text-[13.5px] font-medium text-primary">
            {tag}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(value.filter((t) => t !== tag));
              }}
              className="grid size-5 place-items-center rounded hover:bg-primary/15"
              aria-label={`Remover ${tag}`}
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 120)}
          placeholder={value.length >= max ? `Limite de ${max}` : value.length ? "" : placeholder}
          disabled={value.length >= max}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="h-7 min-w-24 flex-1 bg-transparent px-1.5 text-[15px] outline-none placeholder:text-ink-3"
        />
      </div>
      {showList && (
        <ul id={listId} role="listbox" className="absolute z-30 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lift)]">
          {filtered.map((s, i) => (
            <li key={s} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => add(s)}
                className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[14.5px] text-ink-2", i === active && "bg-surface-2 text-ink")}
              >
                <Plus className="size-3.5 text-ink-3" /> {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
