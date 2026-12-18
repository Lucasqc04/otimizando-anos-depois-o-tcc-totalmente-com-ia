import {
  Award,
  Crown,
  Flame,
  Footprints,
  Gem,
  HandHeart,
  HeartHandshake,
  Megaphone,
  MessagesSquare,
  Rocket,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  footprints: Footprints,
  rocket: Rocket,
  trophy: Trophy,
  crown: Crown,
  "heart-handshake": HeartHandshake,
  flame: Flame,
  gem: Gem,
  "messages-square": MessagesSquare,
  megaphone: Megaphone,
  "hand-heart": HandHeart,
  sparkles: Sparkles,
};

export function BadgeIcon({ icon, earned = true, size = 48, className }: { icon: string; earned?: boolean; size?: number; className?: string }) {
  const Icon = ICONS[icon] ?? Award;
  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center rounded-[30%] transition-transform",
        earned ? "bg-reward text-[#1a1433] shadow-[0_6px_18px_-8px_rgb(255_210_31/0.9),inset_0_-3px_0_rgb(0_0_0/0.12)]" : "border-2 border-dashed border-line-strong bg-surface-2 text-ink-3",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon style={{ width: size * 0.48, height: size * 0.48 }} strokeWidth={2.1} />
    </span>
  );
}
