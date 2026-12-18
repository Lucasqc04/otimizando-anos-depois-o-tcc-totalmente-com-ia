import { Link } from "react-router";
import { Bookmark, CheckCircle2, HeartHandshake, Heart, MessageCircle, Send, Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/misc";
import { DIFFICULTY } from "@/lib/constants";
import { deadlineInfo, formatNumber, timeAgo } from "@/lib/format";
import { useRequireAuth, useToggleBookmark } from "@/lib/queries";
import type { ProjectCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DifficultyMeter, StatusBadge } from "./status";
import { RoleTag } from "./user-chip";

/**
 * O bilhete do desafio. O canhoto à direita carrega o que importa para quem decide participar:
 * a recompensa (amarelo para pago, verde para voluntário), o XP da vitória e o tempo restante.
 */
export function ProjectTicket({ project, className, compact }: { project: ProjectCard; className?: string; compact?: boolean }) {
  const toggleBookmark = useToggleBookmark();
  const requireAuth = useRequireAuth();
  const deadline = deadlineInfo(project.deadline);
  const owner = project.owner;

  return (
    // A sombra fica no invólucro (drop-shadow) porque a máscara do bilhete cortaria um box-shadow.
    <div className={cn("group min-w-0 transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:[filter:drop-shadow(0_14px_22px_hsl(var(--shadow-color)/0.16))]", className)}>
    <article className="ticket relative flex h-full min-h-[188px] transition-colors focus-within:border-primary/60 group-hover:border-line-strong">
      <div className="ticket-perforation" aria-hidden />

      {/* Corpo */}
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 pr-5 sm:p-5">
        <div className="flex items-center gap-2 text-[13px] text-ink-3">
          {owner && (
            <>
              <Avatar name={owner.name} src={owner.avatarUrl} size={22} square />
              <span className="truncate font-medium text-ink-2">{owner.name}</span>
              <RoleTag role={owner.role} />
            </>
          )}
          <span className="ml-auto hidden shrink-0 sm:inline">{timeAgo(project.createdAt)}</span>
        </div>

        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[17px] leading-snug font-semibold tracking-[-0.01em] text-ink">
            <Link to={`/desafios/${project.id}`} className="outline-none after:absolute after:inset-0 after:rounded-[18px] after:content-['']">
              {project.title}
            </Link>
          </h3>
          {!compact && <p className="mt-1 line-clamp-2 text-[14.5px] text-ink-3">{project.summary}</p>}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {project.technologies.slice(0, compact ? 2 : 4).map((tech) => (
            <span key={tech} className="inline-flex h-6 items-center rounded-md bg-surface-2 px-2 text-[12.5px] font-medium text-ink-2">
              {tech}
            </span>
          ))}
          {project.technologies.length > (compact ? 2 : 4) && (
            <span className="inline-flex h-6 items-center px-1 text-[12.5px] text-ink-3">+{project.technologies.length - (compact ? 2 : 4)}</span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ink-3">
          <StatusBadge status={project.status} />
          <span className="inline-flex items-center gap-1" title="Curtidas">
            <Heart className={cn("size-3.5", project.liked && "fill-danger text-danger")} aria-hidden />
            <span className="sr-only">Curtidas:</span>
            {formatNumber(project.likesCount)}
          </span>
          <span className="inline-flex items-center gap-1" title="Comentários">
            <MessageCircle className="size-3.5" aria-hidden />
            <span className="sr-only">Comentários:</span>
            {formatNumber(project.commentsCount)}
          </span>
          <span className="inline-flex items-center gap-1" title="Soluções enviadas">
            <Send className="size-3.5" aria-hidden />
            <span className="sr-only">Soluções:</span>
            {formatNumber(project.submissionsCount)}
          </span>
          {project.submitted && (
            <span className="inline-flex items-center gap-1 font-semibold text-mint">
              <CheckCircle2 className="size-3.5" aria-hidden /> Você participa
            </span>
          )}
        </div>
      </div>

      {/* Canhoto */}
      <div
        className={cn(
          "flex w-[var(--stub)] shrink-0 flex-col items-start justify-between gap-2 rounded-r-[17px] p-4",
          project.isPaid ? "bg-reward-soft" : "bg-mint-soft",
        )}
      >
        <button
          type="button"
          onClick={() => requireAuth("salvar desafios") && toggleBookmark.mutate({ id: project.id, bookmarked: project.bookmarked })}
          className="relative z-10 -mt-1 -mr-1 grid size-8 place-items-center self-end rounded-lg text-ink-3 transition-colors hover:bg-surface/70 hover:text-ink"
          aria-label={project.bookmarked ? "Remover dos salvos" : "Salvar desafio"}
          aria-pressed={project.bookmarked}
        >
          <Bookmark className={cn("size-[18px]", project.bookmarked && "fill-primary text-primary")} />
        </button>

        <div className="min-w-0">
          {project.isPaid && project.reward ? (
            <>
              <p className="numeral flex items-start gap-0.5 leading-none font-bold text-[#1a1433] dark:text-reward">
                <span className="mt-0.5 text-[12px] font-semibold">R$</span>
                <span className="text-[20px] sm:text-[24px]">{formatNumber(project.reward)}</span>
              </p>
              <p className="mt-1 text-xs font-medium text-reward-deep">prêmio em dinheiro</p>
            </>
          ) : (
            <>
              <p className="flex items-center gap-1 text-[13px] leading-tight font-bold text-mint sm:gap-1.5 sm:text-[15px]">
                <HeartHandshake className="size-3.5 shrink-0 sm:size-4" aria-hidden /> Voluntário
              </p>
              <p className="mt-1 text-xs font-medium text-mint/80">impacto social</p>
            </>
          )}
        </div>

        <div className="w-full space-y-1.5">
          <p className="flex items-center gap-1 text-[12.5px] font-semibold text-ink-2">
            <Trophy className="size-3.5 text-reward-deep" aria-hidden />+{DIFFICULTY[project.difficulty].xp} XP
          </p>
          <DifficultyMeter difficulty={project.difficulty} showLabel={false} />
          <p className={cn("text-[12.5px] font-semibold", project.status === "closed" ? "text-ink-3" : deadline.urgent ? "text-ember" : "text-ink-2")}>
            {project.status === "closed" ? "Encerrado" : deadline.past ? "Em avaliação" : deadline.days <= 0 ? "Termina hoje" : `${deadline.days} ${deadline.days === 1 ? "dia" : "dias"}`}
          </p>
        </div>
      </div>
    </article>
    </div>
  );
}

export function ProjectTicketSkeleton() {
  return (
    <div className="ticket flex min-h-[188px]">
      <div className="ticket-perforation" aria-hidden />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <div className="flex gap-1.5">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-20" />
        </div>
        <Skeleton className="mt-auto h-5 w-48" />
      </div>
      <div className="w-[var(--stub)] space-y-3 bg-surface-2/60 p-4">
        <Skeleton className="ml-auto size-6" />
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}
