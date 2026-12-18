import type { ReactNode } from "react";
import { Tooltip as T } from "radix-ui";

export const TooltipProvider = T.Provider;

export function Tooltip({ content, children, side = "top" }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <T.Root delayDuration={250}>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content side={side} sideOffset={6} className="z-50 max-w-64 rounded-lg bg-ink px-2.5 py-1.5 text-[13px] font-medium text-bg shadow-lg">
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
