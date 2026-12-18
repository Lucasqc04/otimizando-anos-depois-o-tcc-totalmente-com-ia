import { useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, CircleDashed, ExternalLink, Send, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton, Tag } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { GithubIcon } from "@/components/domain/brand-icons";
import { DeadlineLabel } from "@/components/domain/status";
import { PageHeader } from "@/layouts/app-layout";
import { formatBRL, timeAgo } from "@/lib/format";
import { useMySubmissions } from "@/lib/queries";
import type { MySubmission } from "@/lib/types";
import { useTitle } from "@/lib/use-title";

type Filter = "all" | MySubmission["status"];

const STATUS_TAG: Record<MySubmission["status"], { label: string; tone: "primary" | "reward" | "neutral"; icon: typeof Trophy }> = {
  submitted: { label: "Aguardando resultado", tone: "primary", icon: CircleDashed },
  winner: { label: "Vencedora", tone: "reward", icon: Trophy },
  not_selected: { label: "Não escolhida", tone: "neutral", icon: CheckCircle2 },
};

export default function MySubmissions() {
  useTitle("Minhas soluções");
  const query = useMySubmissions();
  const [filter, setFilter] = useState<Filter>("all");
  const all = query.data?.items ?? [];
  const items = filter === "all" ? all : all.filter((s) => s.status === filter);
  const count = (f: Filter) => (f === "all" ? all.length : all.filter((s) => s.status === f).length);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Minhas soluções"
        description="Tudo o que você enviou, com o resultado de cada desafio."
        action={
          <Button asChild variant="outline">
            <Link to="/desafios">
              <Send /> Novo desafio
            </Link>
          </Button>
        }
      />
      <div className="mb-6 overflow-x-auto pb-1">
        <Segmented<Filter>
          label="Filtrar soluções"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `Todas (${count("all")})` },
            { value: "submitted", label: `Em andamento (${count("submitted")})` },
            { value: "winner", label: `Vencedoras (${count("winner")})` },
            { value: "not_selected", label: `Não escolhidas (${count("not_selected")})` },
          ]}
        />
      </div>

      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Send />}
          title={all.length === 0 ? "Você ainda não enviou soluções" : "Nada por aqui"}
          description={all.length === 0 ? "Escolha um desafio, resolva do seu jeito e envie o link do repositório. O primeiro envio vale XP extra." : "Nenhuma solução com esse resultado."}
          action={
            all.length === 0 && (
              <Button asChild>
                <Link to="/desafios">Encontrar um desafio</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((s) => {
            const tag = STATUS_TAG[s.status];
            const Icon = tag.icon;
            return (
              <li key={s.id} className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] text-ink-3">{s.project.owner?.name}</p>
                    <Link to={`/desafios/${s.project.id}`} className="mt-0.5 block text-[16.5px] leading-snug font-semibold hover:text-primary">
                      {s.project.title}
                    </Link>
                  </div>
                  <Tag tone={tag.tone}>
                    <Icon /> {tag.label}
                  </Tag>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-ink-3">
                  <span>Atualizada {timeAgo(s.updatedAt)}</span>
                  {s.project.isPaid && s.project.reward && <span className="numeral font-semibold text-reward-deep">{formatBRL(s.project.reward)}</span>}
                  <DeadlineLabel deadline={s.project.deadline} status={s.project.status} />
                </div>
                {s.feedback && <p className="mt-3 rounded-lg bg-reward-soft p-3 text-[14px] text-ink-2">“{s.feedback}”</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <a href={s.repoUrl} target="_blank" rel="noreferrer noopener">
                      <GithubIcon /> Repositório
                    </a>
                  </Button>
                  {s.demoUrl && (
                    <Button asChild variant="outline" size="sm">
                      <a href={s.demoUrl} target="_blank" rel="noreferrer noopener">
                        <ExternalLink /> Versão online
                      </a>
                    </Button>
                  )}
                  <Button asChild variant="ghost" size="sm">
                    <Link to={`/desafios/${s.project.id}`}>{s.project.status === "open" ? "Editar envio" : "Ver desafio"}</Link>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
