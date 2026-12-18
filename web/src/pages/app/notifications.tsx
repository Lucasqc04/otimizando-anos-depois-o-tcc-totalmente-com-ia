import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BellOff, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { NotificationIcon } from "@/components/domain/notification-icon";
import { PageHeader } from "@/layouts/app-layout";
import { api } from "@/lib/api";
import { formatDate, timeAgo } from "@/lib/format";
import { useNotifications } from "@/lib/queries";
import type { NotificationItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTitle } from "@/lib/use-title";

function groupLabel(date: string) {
  const d = new Date(date);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Hoje";
  if (d.toDateString() === yesterday.toDateString()) return "Ontem";
  return formatDate(d, "d 'de' MMMM");
}

export default function Notifications() {
  useTitle("Notificações");
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const list = useNotifications(filter);
  const client = useQueryClient();
  const navigate = useNavigate();
  const items = list.data?.items ?? [];
  const unread = list.data?.unreadCount ?? 0;

  const groups = items.reduce<{ label: string; items: NotificationItem[] }[]>((acc, n) => {
    const label = groupLabel(n.createdAt);
    const last = acc[acc.length - 1];
    if (last?.label === label) last.items.push(n);
    else acc.push({ label, items: [n] });
    return acc;
  }, []);

  const markAll = async () => {
    await api.post("/notifications/read-all");
    client.invalidateQueries({ queryKey: ["notifications"] });
  };

  const open = (n: NotificationItem) => {
    if (!n.read) api.post(`/notifications/${n.id}/read`).then(() => client.invalidateQueries({ queryKey: ["notifications"] }));
    if (n.link) navigate(n.link);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notificações"
        description="Comentários, soluções, vitórias e conquistas."
        action={
          unread > 0 && (
            <Button variant="outline" onClick={markAll}>
              <CheckCheck /> Marcar todas como lidas
            </Button>
          )
        }
      />
      <Segmented
        label="Filtrar notificações"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "Todas" },
          { value: "unread", label: unread ? `Não lidas (${unread})` : "Não lidas" },
        ]}
        className="mb-6"
      />
      {list.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={<BellOff />} title={filter === "unread" ? "Tudo lido por aqui" : "Nenhuma notificação ainda"} description="Quando alguém comentar, enviar uma solução ou você ganhar uma conquista, avisamos aqui." />
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label}>
              <h2 className="mb-2 text-sm font-semibold text-ink-3">{g.label}</h2>
              <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
                {g.items.map((n) => (
                  <li key={n.id} className="border-b border-line last:border-b-0">
                    <button type="button" onClick={() => open(n)} className={cn("flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-2", !n.read && "bg-primary-soft/40")}>
                      <NotificationIcon type={n.type} />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-[14.5px]", n.read ? "text-ink-2" : "font-semibold text-ink")}>{n.title}</span>
                        {n.body && <span className="mt-0.5 block text-[14px] text-ink-3">{n.body}</span>}
                        <span className="mt-1 block text-xs text-ink-3">{timeAgo(n.createdAt)}</span>
                      </span>
                      {!n.read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" aria-label="Não lida" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
