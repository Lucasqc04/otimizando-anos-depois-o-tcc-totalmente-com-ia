import { Link, useParams } from "react-router";
import { CalendarDays, ExternalLink, Flame, Globe, Lock, MapPin, MessageCircle, Pencil, Send, Trophy, UserX, Medal, BriefcaseBusiness } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel, PanelHeader, Skeleton, Tag } from "@/components/ui/misc";
import { Tooltip } from "@/components/ui/tooltip";
import { BadgeIcon } from "@/components/domain/badge-icon";
import { GithubIcon, InstagramIcon, LinkedinIcon, WhatsappIcon } from "@/components/domain/brand-icons";
import { LevelRing, XpBar } from "@/components/domain/level";
import { ProjectTicket } from "@/components/domain/project-ticket";
import { StatStrip } from "@/components/domain/stat-strip";
import { RoleTag } from "@/components/domain/user-chip";
import { ApiError } from "@/lib/api";
import { formatDate, formatNumber, levelProgress, plural } from "@/lib/format";
import { useProfile } from "@/lib/queries";
import type { ProfileResponse } from "@/lib/types";
import { toHref } from "@/lib/utils";
import { useTitle } from "@/lib/use-title";

export default function Profile() {
  const { username = "" } = useParams();
  const profile = useProfile(username.toLowerCase());
  useTitle(profile.data ? `${profile.data.user.name} (@${profile.data.user.username})` : "Perfil");

  if (profile.isPending) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  if (profile.isError || !profile.data) {
    const notFound = profile.error instanceof ApiError && profile.error.status === 404;
    return (
      <EmptyState
        className="mx-auto max-w-2xl"
        icon={<UserX />}
        title={notFound ? "Perfil não encontrado" : "Não foi possível abrir o perfil"}
        description={notFound ? `Não existe ninguém com o usuário @${username}.` : "Verifique sua conexão e tente de novo."}
        action={
          <Button asChild variant="outline">
            <Link to="/ranking">Ver o ranking</Link>
          </Button>
        }
      />
    );
  }
  return <ProfileView data={profile.data} />;
}

function ProfileView({ data }: { data: ProfileResponse }) {
  const { user, stats, badges, portfolio, projects, isMe } = data;
  const isDev = user.role === "dev";
  const progress = levelProgress(user.xp, user.level);
  const earned = badges.filter((b) => b.earnedAt).length;

  const links = [
    { key: "github", href: toHref(user.links.github, "https://github.com/"), icon: GithubIcon, label: "GitHub" },
    { key: "linkedin", href: toHref(user.links.linkedin, "https://www.linkedin.com/in/"), icon: LinkedinIcon, label: "LinkedIn" },
    { key: "instagram", href: toHref(user.links.instagram, "https://www.instagram.com/"), icon: InstagramIcon, label: "Instagram" },
    { key: "whatsapp", href: user.links.whatsapp ? `https://wa.me/${user.links.whatsapp.replace(/\D/g, "")}` : null, icon: WhatsappIcon, label: "WhatsApp" },
    { key: "website", href: toHref(user.links.website), icon: Globe, label: "Site" },
  ].filter((l) => l.href);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Panel className="overflow-hidden">
        <div className="h-24 bg-[linear-gradient(120deg,var(--primary),#2a1a63)] sm:h-32" aria-hidden />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <Avatar name={user.name} src={user.avatarUrl} size={112} square={!isDev} className="border-4 border-surface" />
            <div className="flex gap-2">
              {links.map(({ key, href, icon: Icon, label }) => (
                <Tooltip key={key} content={label}>
                  <Button asChild variant="outline" size="icon">
                    <a href={href!} target="_blank" rel="noreferrer noopener me" aria-label={label}>
                      <Icon />
                    </a>
                  </Button>
                </Tooltip>
              ))}
              {isMe && (
                <Button asChild variant="secondary">
                  <Link to="/configuracoes">
                    <Pencil /> Editar perfil
                  </Link>
                </Button>
              )}
            </div>
          </div>
          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="display text-[26px] sm:text-[32px]">{user.name}</h1>
              <RoleTag role={user.role} />
            </div>
            <p className="text-[15px] text-ink-3">@{user.username}</p>
            {user.headline && <p className="mt-2 text-[16.5px] text-ink-2">{user.headline}</p>}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-ink-3">
              {user.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4" /> {user.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4" /> Na HastyDEV desde {formatDate(user.memberSince, "MMMM 'de' yyyy")}
              </span>
              {user.streak > 1 && (
                <span className="inline-flex items-center gap-1.5 text-ember">
                  <Flame className="size-4" /> {plural(user.streak, "dia", "dias")} seguidos
                </span>
              )}
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <StatStrip
            items={
              isDev
                ? [
                    { label: "Vitórias", value: formatNumber(stats.wins), icon: <Trophy /> },
                    { label: "Soluções", value: formatNumber(stats.submissions), icon: <Send /> },
                    { label: "Comentários", value: formatNumber(stats.comments), icon: <MessageCircle /> },
                    { label: "Ranking", value: stats.rank ? `${stats.rank}º` : "–", icon: <Medal /> },
                  ]
                : [
                    { label: "Desafios publicados", value: formatNumber(stats.projects), icon: <BriefcaseBusiness /> },
                    { label: "Comentários", value: formatNumber(stats.comments), icon: <MessageCircle /> },
                    { label: "XP", value: formatNumber(user.xp), icon: <Medal /> },
                  ]
            }
          />

          {(user.bio || user.skills.length > 0) && (
            <Panel className="p-5">
              <h2 className="text-[17px] font-semibold">Sobre</h2>
              {user.bio && <p className="mt-2 text-[15px] whitespace-pre-line text-ink-2">{user.bio}</p>}
              {user.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {user.skills.map((s) => (
                    <Tag key={s} tone="primary">
                      {s}
                    </Tag>
                  ))}
                </div>
              )}
            </Panel>
          )}

          {isDev ? (
            <section aria-labelledby="portfolio">
              <h2 id="portfolio" className="mb-3 text-[19px] font-semibold">
                Portfólio
              </h2>
              {portfolio.length === 0 ? (
                <EmptyState
                  icon={<Trophy />}
                  title={isMe ? "Seu portfólio começa no primeiro desafio vencido" : "Nenhum desafio vencido ainda"}
                  description={isMe ? "Cada solução escolhida vira um case aqui, com o recado de quem publicou." : "Os desafios que essa pessoa vencer aparecem aqui."}
                  action={
                    isMe && (
                      <Button asChild>
                        <Link to="/desafios">Encontrar um desafio</Link>
                      </Button>
                    )
                  }
                />
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {portfolio.map((item) => (
                    <li key={item.submissionId} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
                      <div className="flex items-center gap-2 text-[13px] text-ink-3">
                        <Trophy className="size-4 text-reward-deep" /> Venceu para {item.project.owner?.name}
                      </div>
                      <Link to={`/desafios/${item.project.id}`} className="mt-2 text-[16px] leading-snug font-semibold hover:text-primary">
                        {item.project.title}
                      </Link>
                      {item.feedback && <p className="mt-2 line-clamp-3 text-[14px] text-ink-2">“{item.feedback}”</p>}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.project.technologies.slice(0, 4).map((t) => (
                          <Tag key={t}>{t}</Tag>
                        ))}
                      </div>
                      <div className="mt-auto flex gap-2 pt-4">
                        <Button asChild variant="outline" size="sm">
                          <a href={item.repoUrl} target="_blank" rel="noreferrer noopener">
                            <GithubIcon /> Código
                          </a>
                        </Button>
                        {item.demoUrl && (
                          <Button asChild variant="outline" size="sm">
                            <a href={item.demoUrl} target="_blank" rel="noreferrer noopener">
                              <ExternalLink /> Ver online
                            </a>
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : (
            <section aria-labelledby="desafios-org">
              <h2 id="desafios-org" className="mb-3 text-[19px] font-semibold">
                Desafios publicados
              </h2>
              {projects.length === 0 ? (
                <EmptyState icon={<BriefcaseBusiness />} title="Nenhum desafio publicado ainda" />
              ) : (
                <div className="grid gap-4">
                  {projects.map((p) => (
                    <ProjectTicket key={p.id} project={p} />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <Panel className="p-5">
            <div className="flex items-center gap-4">
              <LevelRing level={user.level} current={progress.current} needed={progress.needed} size={72} />
              <div className="min-w-0">
                <p className="text-[13px] text-ink-3">Nível {user.level}</p>
                <p className="display text-[20px]">{user.levelTitle}</p>
                <p className="numeral text-[13px] text-ink-3">{formatNumber(user.xp)} XP no total</p>
              </div>
            </div>
            <XpBar current={progress.current} needed={progress.needed} className="mt-4" />
          </Panel>

          <Panel>
            <PanelHeader title="Conquistas" description={`${earned} de ${badges.length} desbloqueadas`} />
            <ul className="grid grid-cols-4 gap-3 px-5 pb-5">
              {badges.map((b) => (
                <li key={b.id} className="flex justify-center">
                  <Tooltip
                    content={
                      <span className="block max-w-52 text-center">
                        <strong className="block">{b.name}</strong>
                        {b.description}
                        {b.earnedAt && <span className="mt-1 block opacity-70">Desde {formatDate(b.earnedAt)}</span>}
                      </span>
                    }
                  >
                    <button type="button" className="relative rounded-[30%] focus-visible:ring-4 focus-visible:ring-primary/30 focus-visible:outline-none" aria-label={`${b.name}: ${b.earnedAt ? "conquistada" : "bloqueada"}. ${b.description}`}>
                      <BadgeIcon icon={b.icon} earned={Boolean(b.earnedAt)} size={52} />
                      {!b.earnedAt && <Lock className="absolute -right-1 -bottom-1 size-4 rounded-full bg-surface p-0.5 text-ink-3" aria-hidden />}
                    </button>
                  </Tooltip>
                </li>
              ))}
            </ul>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
