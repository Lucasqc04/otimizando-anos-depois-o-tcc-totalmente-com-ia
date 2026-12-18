import { useState } from "react";
import { Link } from "react-router";
import { Crown, Medal, Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { LevelPill } from "@/components/domain/level";
import { PageHeader } from "@/layouts/app-layout";
import { useAuth } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import { useLeaderboard } from "@/lib/queries";
import type { LeaderboardEntry } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTitle } from "@/lib/use-title";

type Period = "all" | "month" | "week";

const PERIODS: { value: Period; label: string }[] = [
  { value: "all", label: "Geral" },
  { value: "month", label: "Este mês" },
  { value: "week", label: "Últimos 7 dias" },
];

export default function Leaderboard() {
  useTitle("Ranking");
  const [period, setPeriod] = useState<Period>("all");
  const board = useLeaderboard(period);
  const { user } = useAuth();
  const items = board.data?.items ?? [];
  const podium = items.slice(0, 3);
  const rest = items.slice(3);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Ranking"
        description={period === "all" ? "Devs com mais XP desde o começo. Cada desafio vencido, solução enviada e dia ativo conta." : "XP ganho no período. Uma boa semana pode colocar você no pódio."}
      />
      <Segmented label="Período do ranking" value={period} onChange={setPeriod} options={PERIODS} className="mb-8" />

      {board.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={<Trophy />} title="Ninguém pontuou neste período ainda" description="Envie uma solução ou comente em um desafio para aparecer aqui." />
      ) : (
        <div className={cn("transition-opacity", board.isPlaceholderData && "opacity-60")}>
          <ol className="mb-6 grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Pódio">
            {[podium[1], podium[0], podium[2]].map((entry, i) =>
              entry ? <PodiumSpot key={entry.user.id} entry={entry} place={[2, 1, 3][i]} isMe={entry.user.id === user?.id} /> : <li key={i} />,
            )}
          </ol>

          {rest.length > 0 && (
            <ol className="overflow-hidden rounded-2xl border border-line bg-surface" start={4}>
              {rest.map((entry) => (
                <Row key={entry.user.id} entry={entry} isMe={entry.user.id === user?.id} />
              ))}
            </ol>
          )}

          {board.data?.me && (
            <div className="mt-4">
              <p className="mb-2 text-sm text-ink-3">Sua posição</p>
              <ol className="overflow-hidden rounded-2xl border border-primary/40 bg-surface">
                <Row entry={board.data.me} isMe />
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PodiumSpot({ entry, place, isMe }: { entry: LeaderboardEntry; place: number; isMe: boolean }) {
  const heights = { 1: "h-28 sm:h-36", 2: "h-20 sm:h-24", 3: "h-14 sm:h-16" } as Record<number, string>;
  const ring = { 1: "ring-reward", 2: "ring-[#c7c3d6]", 3: "ring-[#d99a6c]" } as Record<number, string>;
  return (
    <li className="flex min-w-0 flex-col items-center text-center">
      <Link to={`/u/${entry.user.username}`} className="group flex min-w-0 flex-col items-center">
        <span className="relative">
          {place === 1 && <Crown className="absolute -top-6 left-1/2 size-6 -translate-x-1/2 text-reward-deep" aria-hidden />}
          <Avatar name={entry.user.name} src={entry.user.avatarUrl} size={place === 1 ? 76 : 60} className={cn("ring-4", ring[place])} />
        </span>
        <span className={cn("mt-3 max-w-full truncate text-[14.5px] font-semibold group-hover:text-primary", isMe && "text-primary")}>{entry.user.name}</span>
        <LevelPill level={entry.user.level} className="mt-1" />
      </Link>
      <div className={cn("mt-3 flex w-full flex-col items-center justify-start rounded-t-xl pt-3", heights[place], place === 1 ? "bg-reward text-[#1a1433]" : "bg-surface-2")}>
        <span className="numeral text-[22px] leading-none font-bold">{place}º</span>
        <span className="numeral mt-1 text-[12.5px] font-semibold opacity-80">{formatNumber(entry.score)} XP</span>
      </div>
    </li>
  );
}

function Row({ entry, isMe }: { entry: LeaderboardEntry; isMe: boolean }) {
  return (
    <li className={cn("flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:gap-4 sm:px-5", isMe && "bg-primary-soft/60")}>
      <span className="numeral w-8 shrink-0 text-center text-[15px] font-semibold text-ink-3">{entry.position}º</span>
      <Link to={`/u/${entry.user.username}`} className="flex min-w-0 flex-1 items-center gap-3 hover:[&_.nome]:text-primary">
        <Avatar name={entry.user.name} src={entry.user.avatarUrl} size={38} />
        <span className="min-w-0">
          <span className="nome block truncate text-[15px] font-semibold">
            {entry.user.name}
            {isMe && <span className="ml-1.5 text-[13px] font-medium text-primary">(você)</span>}
          </span>
          <span className="block truncate text-[13px] text-ink-3">{entry.user.levelTitle}</span>
        </span>
      </Link>
      {entry.wins !== undefined && (
        <span className="hidden items-center gap-1 text-[13px] text-ink-3 sm:inline-flex" title="Desafios vencidos">
          <Medal className="size-4" /> {entry.wins}
        </span>
      )}
      <span className="numeral w-24 shrink-0 text-right text-[15px] font-semibold">{formatNumber(entry.score)} XP</span>
    </li>
  );
}
