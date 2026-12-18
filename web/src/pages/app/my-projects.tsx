import { useState } from "react";
import { Link } from "react-router";
import { BriefcaseBusiness, Eye, MessageCircle, Pencil, Plus, Send, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { DeadlineLabel, StatusBadge } from "@/components/domain/status";
import { PageHeader } from "@/layouts/app-layout";
import { formatBRL, formatNumber, timeAgo } from "@/lib/format";
import { useMyProjects } from "@/lib/queries";
import type { ProjectStatus } from "@/lib/types";
import { useTitle } from "@/lib/use-title";

type Filter = "all" | ProjectStatus;

export default function MyProjects() {
  useTitle("Meus desafios");
  const query = useMyProjects();
  const [filter, setFilter] = useState<Filter>("all");
  const all = query.data?.items ?? [];
  const items = filter === "all" ? all : all.filter((p) => p.status === filter);
  const count = (f: Filter) => (f === "all" ? all.length : all.filter((p) => p.status === f).length);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Meus desafios"
        description="Acompanhe as soluções recebidas e escolha as vencedoras."
        action={
          <Button asChild>
            <Link to="/desafios/novo">
              <Plus /> Publicar desafio
            </Link>
          </Button>
        }
      />
      <div className="mb-6 overflow-x-auto pb-1">
        <Segmented<Filter>
          label="Filtrar desafios"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `Todos (${count("all")})` },
            { value: "open", label: `Abertos (${count("open")})` },
            { value: "reviewing", label: `Em avaliação (${count("reviewing")})` },
            { value: "closed", label: `Encerrados (${count("closed")})` },
          ]}
        />
      </div>

      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BriefcaseBusiness />}
          title={all.length === 0 ? "Nenhum desafio publicado" : "Nada por aqui"}
          description={all.length === 0 ? "Descreva o problema do seu negócio ou da sua ONG e receba soluções de devs da comunidade." : "Nenhum desafio nesta situação."}
          action={
            all.length === 0 && (
              <Button asChild>
                <Link to="/desafios/novo">
                  <Plus /> Publicar desafio
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <ul>
            {items.map((p) => (
              <li key={p.id} className="flex flex-col gap-4 border-b border-line p-5 last:border-b-0 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={p.status} />
                    <DeadlineLabel deadline={p.deadline} status={p.status} />
                  </div>
                  <Link to={`/desafios/${p.id}`} className="mt-2 block text-[16.5px] leading-snug font-semibold hover:text-primary">
                    {p.title}
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-ink-3">
                    <span>Publicado {timeAgo(p.createdAt)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Send className="size-3.5" /> {formatNumber(p.submissionsCount)} soluções
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="size-3.5" /> {formatNumber(p.commentsCount)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="size-3.5" /> {formatNumber(p.views)}
                    </span>
                    {p.isPaid && p.reward && <span className="numeral font-semibold text-reward-deep">{formatBRL(p.reward)}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  {p.status !== "closed" && (
                    <Button asChild variant="ghost" size="sm">
                      <Link to={`/desafios/${p.id}/editar`}>
                        <Pencil /> Editar
                      </Link>
                    </Button>
                  )}
                  {p.status !== "closed" && p.submissionsCount > 0 ? (
                    <Button asChild variant="reward" size="sm">
                      <Link to={`/desafios/${p.id}#solucoes`}>
                        <Trophy /> Avaliar soluções
                      </Link>
                    </Button>
                  ) : (
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/desafios/${p.id}`}>Ver desafio</Link>
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
