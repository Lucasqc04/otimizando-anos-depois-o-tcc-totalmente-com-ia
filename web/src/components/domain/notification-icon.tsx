import { AtSign, Bell, CalendarClock, Gem, Heart, MessageCircle, Send, Sparkles, Trophy, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

const MAP = {
  comment: { icon: MessageCircle, cls: "bg-primary-soft text-primary" },
  reply: { icon: AtSign, cls: "bg-primary-soft text-primary" },
  submission: { icon: Send, cls: "bg-mint-soft text-mint" },
  winner: { icon: Trophy, cls: "bg-reward text-[#1a1433]" },
  not_selected: { icon: Undo2, cls: "bg-surface-2 text-ink-3" },
  like: { icon: Heart, cls: "bg-danger-soft text-danger" },
  level_up: { icon: Gem, cls: "bg-reward-soft text-reward-deep" },
  badge: { icon: Sparkles, cls: "bg-reward-soft text-reward-deep" },
  deadline: { icon: CalendarClock, cls: "bg-ember-soft text-ember" },
} as const;

export function NotificationIcon({ type, className }: { type: string; className?: string }) {
  const entry = MAP[type as keyof typeof MAP] ?? { icon: Bell, cls: "bg-surface-2 text-ink-3" };
  const Icon = entry.icon;
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", entry.cls, className)} aria-hidden>
      <Icon className="size-4" />
    </span>
  );
}
