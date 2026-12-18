import type { ReactNode } from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  hideClose?: boolean;
}

export function Dialog({ open, onOpenChange, title, description, children, footer, className, hideClose }: DialogProps) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-[#0d0820]/55 backdrop-blur-[2px] data-[state=open]:animate-[rise_200ms_ease-out]" />
        <D.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-lift)] outline-none",
            className,
          )}
        >
          <D.Title className="pr-8 text-xl font-semibold">{title}</D.Title>
          {description ? <D.Description className="mt-1.5 text-[15px] text-ink-3">{description}</D.Description> : <D.Description className="sr-only">{String(title)}</D.Description>}
          {children && <div className="mt-5">{children}</div>}
          {footer && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>}
          {!hideClose && (
            <D.Close className="absolute top-4 right-4 grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink" aria-label="Fechar">
              <X className="size-4" />
            </D.Close>
          )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
