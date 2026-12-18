import { Link } from "react-router";
import { BriefcaseBusiness, CalendarClock, CheckCheck, Eye, Flame, Inbox, Medal, Plus, Send, Sparkles, Trophy, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel, PanelHeader, Skeleton } from "@/components/ui/misc";
import { LevelRing, XpBar } from "@/components/domain/level";
import { ProjectTicket, ProjectTicketSkeleton } from "@/components/domain/project-ticket";
import { StatStrip, WeekChart } from "@/components/domain/stat-strip";
import { UserChip } from "@/components/domain/user-chip";
import { PageHeader } from "@/layouts/app-layout";
import { useAuth } from "@/lib/auth";
import { formatNumber, plural, timeAgo } from "@/lib/format";
import { useDashboard } from "@/lib/queries";
import type { DevDashboard, OrgDashboard, SelfUser, XpEventItem } from "@/lib/types";
import { useTitle } from "@/lib/use-title";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export default function Dashboard() {
  useTitle("Início");
  const { user } = useAuth();
  const dashboard = useDashboard();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={`${greeting()}, ${user.firstName}`}
        description={user.role === "dev" ? "Veja seu progresso e os desafios que combinam com você." : "Acompanhe seus desafios e as soluções que chegaram."}
        action={
          user.role === "dev" ? (
            <Button asChild>
              <Link to="/desafios">
                <Sparkles /> Encontrar desafios
              </Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/desafios/novo">
                <Plus /> Publicar desafio
              </Link>
            </Button>
          )
        }
      />
      {dashboard.isPending ? (
        <DashboardSkeleton />
      ) : dashboard.isError ? (
        <EmptyState icon={<Inbox />} title="Não foi possível carregar seu painel" description="Verifique sua conexão e tente de novo." action={<Button onClick={() => dashboard.refetch()}>Tentar de novo</Button>} />
      ) : dashboard.data.kind === "dev" ? (
        <DevView data={dashboard.data} user={user} />
      ) : (
        <OrgView data={dashboard.data} user={user} />
      )}
    </div>
  );
}

function LevelPanel({ user, data }: { user: SelfUser; data: DevDashboard | OrgDashboard }) {
  const missing = user.progress.needed - user.progress.current;
  return (
    <Panel className="grid gap-6 p-5 md:grid-cols-[1fr_minmax(0,300px)]">
      <div className="flex items-center gap-5">
        <LevelRing level={user.level} current={user.progress.current} needed={user.progress.needed} size={92} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-ink-3">Seu nível</p>
          <p className="display text-[26px]">{user.levelTitle}</p>
          <XpBar current={user.progress.current} needed={user.progress.needed} className="mt-3 max-w-sm" hideLabel />
          <p className="mt-2 text-[13.5px] text-ink-2">
            <strong className="numeral">{formatNumber(user.progress.current)}</strong> de {formatNumber(user.progress.needed)} XP. Faltam <strong className="numeral">{formatNumber(missing)}</strong> para o nível {user.level + 1}.{" "}
            <Link to="/ranking" className="font-semibold text-primary hover:underline">
              Ver ranking
            </Link>
          </p>
        </div>
      </div>
      <div className="border-line md:border-l md:pl-6">
        <WeekChart week={data.week} />
      </div>
    </Panel>
  );
}

function XpFeed({ events }: { events: XpEventItem[] }) {
  return (
    <Panel>
      <PanelHeader title="Atividade recente" description="De onde veio seu XP." />
      {events.length === 0 ? (
        <p className="px-5 pb-5 text-[14px] text-ink-3">Seu XP vai aparecer aqui. Comece entrando todo dia e comentando nos desafios.</p>
      ) : (
        <ul className="px-2 pb-3">
          {events.map((e) => (
            <li key={e.id} className="flex items-center gap-3 rounded-lg px-3 py-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-reward-soft text-reward-deep">
                <Zap className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium">{e.label}</p>
                <p className="text-xs text-ink-3">{timeAgo(e.createdAt)}</p>
              </div>
              <span className="numeral text-[14px] font-semibold text-reward-deep">+{e.amount}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function DevView({ data, user }: { data: DevDashboard; user: SelfUser }) {
  return (
    <div className="space-y-6">
      <LevelPanel user={user} data={data} />
      <StatStrip
        items={[
          { label: "Soluções enviadas", value: formatNumber(data.stats.submissions), icon: <Send /> },
          { label: "Vitórias", value: formatNumber(data.stats.wins), icon: <Trophy /> },
          { label: "Posição no ranking", value: data.stats.rank ? `${data.stats.rank}º` : "–", icon: <Medal /> },
          {
            label: "Sequência",
            value: plural(data.stats.streak, "dia", "dias"),
            icon: <Flame />,
            hint: `Recorde: ${plural(data.stats.bestStreak, "dia", "dias")}`,
          },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <section>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-semibold">Recomendados para você</h2>
                <p className="text-sm text-ink-3">{user.skills.length ? "Com base nas suas habilidades." : "Adicione habilidades no perfil para recomendações melhores."}</p>
              </div>
              <Link to="/desafios" className="shrink-0 text-sm font-semibold text-primary hover:underline">
                Ver todos
              </Link>
            </div>
            {data.recommended.length === 0 ? (
              <EmptyState icon={<BriefcaseBusiness />} title="Nenhum desafio aberto agora" description="Novos desafios aparecem toda semana. Salve os que gostar para não perder o prazo." />
            ) : (
              <div className="grid gap-4">
                {data.recommended.map((p) => (
                  <ProjectTicket key={p.id} project={p} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <Panel>
            <PanelHeader title="Prazos chegando" description="Desafios que você enviou ou salvou." />
            {data.deadlines.length === 0 ? (
              <p className="px-5 pb-5 text-[14px] text-ink-3">Nada com prazo próximo. Salve desafios para acompanhar por aqui.</p>
            ) : (
              <ul className="px-2 pb-3">
                {data.deadlines.map((p) => (
                  <li key={p.id}>
                    <Link to={`/desafios/${p.id}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-2">
                      <CalendarClock className="size-4 shrink-0 text-ember" />
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{p.title}</span>
                      <span className="shrink-0 text-xs text-ink-3">{timeAgo(p.deadline)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <XpFeed events={data.xpEvents} />
        </aside>
      </div>
    </div>
  );
}

function OrgView({ data, user }: { data: OrgDashboard; user: SelfUser }) {
  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          { label: "Desafios publicados", value: formatNumber(data.stats.projects), icon: <BriefcaseBusiness /> },
          { label: "Recebendo soluções", value: formatNumber(data.stats.open), icon: <Sparkles /> },
          { label: "Soluções recebidas", value: formatNumber(data.stats.submissions), icon: <Send /> },
          { label: "Encerrados", value: formatNumber(data.stats.closed), icon: <CheckCheck /> },
          { label: "Visualizações", value: formatNumber(data.stats.views), icon: <Eye /> },
        ]}
      />

      {data.needsReview.length > 0 && (
        <Panel className="border-reward/50 bg-reward-soft/40">
          <PanelHeader title="Precisam da sua decisão" description="Esses desafios já receberam soluções. Escolha a vencedora para encerrar e premiar quem resolveu." />
          <ul className="space-y-2 px-5 pb-5">
            {data.needsReview.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.title}</p>
                  <p className="text-[13px] text-ink-3">{plural(p.submissionsCount, "solução recebida", "soluções recebidas")}</p>
                </div>
                <Button asChild variant="reward" size="sm">
                  <Link to={`/desafios/${p.id}#solucoes`}>
                    <Trophy /> Escolher vencedor
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="text-[19px] font-semibold">Seus desafios</h2>
            <Link to="/meus-desafios" className="text-sm font-semibold text-primary hover:underline">
              Gerenciar
            </Link>
          </div>
          {data.projects.length === 0 ? (
            <EmptyState
              icon={<BriefcaseBusiness />}
              title="Publique seu primeiro desafio"
              description={`Conte o que ${user.role === "ong" ? "a sua ONG" : "o seu negócio"} precisa. Devs da comunidade enviam soluções e você escolhe a melhor.`}
              action={
                <Button asChild>
                  <Link to="/desafios/novo">
                    <Plus /> Publicar desafio
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4">
              {data.projects.map((p) => (
                <ProjectTicket key={p.id} project={p} />
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <Panel>
            <PanelHeader title="Soluções recentes" />
            {data.recentSubmissions.length === 0 ? (
              <p className="px-5 pb-5 text-[14px] text-ink-3">As soluções enviadas para seus desafios aparecem aqui.</p>
            ) : (
              <ul className="space-y-1 px-2 pb-3">
                {data.recentSubmissions.map((s) => (
                  <li key={s.id} className="rounded-lg px-3 py-2.5 hover:bg-surface-2">
                    {s.dev && <UserChip user={s.dev} size={32} sub={timeAgo(s.createdAt)} />}
                    {s.project && (
                      <Link to={`/desafios/${s.project.id}#solucoes`} className="mt-1.5 block truncate pl-[44px] text-[13.5px] font-medium text-primary hover:underline">
                        {s.project.title}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <XpFeed events={data.xpEvents} />
        </aside>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-40 rounded-2xl" />
      <Skeleton className="h-24 rounded-2xl" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <ProjectTicketSkeleton />
          <ProjectTicketSkeleton />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
