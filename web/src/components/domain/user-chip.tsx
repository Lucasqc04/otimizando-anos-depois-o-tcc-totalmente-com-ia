import { Link } from "react-router";
import { BadgeCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { ROLE_LABEL } from "@/lib/constants";
import type { PublicUser } from "@/lib/types";
import { cn } from "@/lib/utils";

export function RoleTag({ role, className }: { role: PublicUser["role"]; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded px-1.5 text-[11.5px] font-semibold",
        role === "ong" && "bg-mint-soft text-mint",
        role === "mei" && "bg-ember-soft text-ember",
        role === "dev" && "bg-primary-soft text-primary",
        role === "admin" && "bg-ink text-bg",
        className,
      )}
    >
      {ROLE_LABEL[role]}
    </span>
  );
}

export function UserChip({ user, size = 36, sub, className, link = true }: { user: PublicUser; size?: number; sub?: React.ReactNode; className?: string; link?: boolean }) {
  const content = (
    <>
      <Avatar name={user.name} src={user.avatarUrl} size={size} square={user.role !== "dev"} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-semibold text-ink">{user.name}</span>
          {user.role !== "dev" && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Organização verificada" />}
        </span>
        <span className="block truncate text-[13px] text-ink-3">{sub ?? `@${user.username}`}</span>
      </span>
    </>
  );
  return link ? (
    <Link to={`/u/${user.username}`} className={cn("flex min-w-0 items-center gap-2.5 rounded-lg hover:[&_.font-semibold]:text-primary", className)}>
      {content}
    </Link>
  ) : (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>{content}</div>
  );
}
