import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Popover } from "radix-ui";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { keys, useNotifications, useUnreadCount } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { NotificationIcon } from "./notification-icon";

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const unread = useUnreadCount(true);
  const list = useNotifications("all", open);
  const count = unread.data?.unreadCount ?? 0;

  const markAll = async () => {
    await api.post("/notifications/read-all");
    client.invalidateQueries({ queryKey: ["notifications"] });
  };

  const openItem = async (id: number, link: string | null, read: boolean) => {
    setOpen(false);
    if (!read) api.post(`/notifications/${id}/read`).then(() => client.invalidateQueries({ queryKey: ["notifications"] }));
    if (link) navigate(link);
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) client.invalidateQueries({ queryKey: keys.notifications("all") });
      }}
    >
      <Popover.Trigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={count ? `Notificações, ${count} não lidas` : "Notificações"}>
          <Bell />
          {count > 0 && (
            <span className="numeral absolute top-1.5 right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-ember px-1 text-[10px] font-bold text-white ring-2 ring-bg">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} className="z-50 w-[min(400px,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface shadow-[var(--shadow-lift)] data-[state=open]:animate-[rise_160ms_ease-out]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-semibold">Notificações</h2>
            {count > 0 && (
              <button onClick={markAll} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[13px] font-medium text-primary hover:bg-primary-soft">
                <CheckCheck className="size-4" /> Marcar todas como lidas
              </button>
            )}
          </div>
          <div className="max-h-[420px] overflow-y-auto p-1.5">
            {list.isPending ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3 p-2.5">
                  <Skeleton className="size-9" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))
            ) : list.data?.items.length ? (
              list.data.items.slice(0, 8).map((n) => (
                <button
                  key={n.id}
                  onClick={() => openItem(n.id, n.link, n.read)}
                  className={cn("flex w-full gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-surface-2", !n.read && "bg-primary-soft/40")}
                >
                  <NotificationIcon type={n.type} />
                  <span className="min-w-0 flex-1">
                    <span className={cn("line-clamp-2 text-[14px] leading-snug", n.read ? "text-ink-2" : "font-semibold text-ink")}>{n.title}</span>
                    <span className="mt-0.5 block text-xs text-ink-3">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Não lida" />}
                </button>
              ))
            ) : (
              <div className="px-6 py-10 text-center">
                <Bell className="mx-auto size-8 text-ink-3" />
                <p className="mt-3 font-semibold">Tudo em dia</p>
                <p className="mt-1 text-sm text-ink-3">Avisamos aqui quando alguém comentar, enviar solução ou quando você ganhar XP.</p>
              </div>
            )}
          </div>
          <div className="border-t border-line p-1.5">
            <Link to="/notificacoes" onClick={() => setOpen(false)} className="block rounded-xl py-2 text-center text-sm font-semibold text-primary hover:bg-primary-soft">
              Ver todas
            </Link>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
