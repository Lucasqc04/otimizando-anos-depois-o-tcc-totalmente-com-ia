import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft, Bookmark, Building2, CheckCircle2, Download, ExternalLink, Eye, FileText, Globe, Heart,
  HeartHandshake, LogIn, MessageCircle, MoreHorizontal, Pencil, Reply, Send, Share2, Trash2, Trophy, Undo2, Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { EmptyState, Panel, Skeleton, Tag } from "@/components/ui/misc";
import { GithubIcon } from "@/components/domain/brand-icons";
import { LevelPill } from "@/components/domain/level";
import { RichText } from "@/components/domain/rich-text";
import { DifficultyMeter, StatusBadge } from "@/components/domain/status";
import { RoleTag, UserChip } from "@/components/domain/user-chip";
import { ApiError, api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DIFFICULTY } from "@/lib/constants";
import { deadlineInfo, formatBRL, formatBytes, formatDate, formatNumber, plural, timeAgo } from "@/lib/format";
import { keys, useComments, useProject, useRequireAuth, useRewardingMutation, useSubmissions, useToggleBookmark, useToggleLike } from "@/lib/queries";
import type { CommentItem, ProjectDetail as Project, Rewards, Submission } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTitle } from "@/lib/use-title";

export default function ProjectDetail() {
  const { id: idParam } = useParams();
  const id = Number(idParam);
  const project = useProject(id);
  useTitle(project.data?.title ?? "Desafio");

  if (project.isPending) return <DetailSkeleton />;
  if (project.isError || !project.data) {
    const notFound = project.error instanceof ApiError && project.error.status === 404;
    return (
      <EmptyState
        icon={<FileText />}
        title={notFound ? "Esse desafio não existe mais" : "Não foi possível abrir o desafio"}
        description={notFound ? "Ele pode ter sido removido por quem publicou." : "Verifique sua conexão e tente de novo."}
        action={
          <Button asChild variant="outline">
            <Link to="/desafios">Ver outros desafios</Link>
          </Button>
        }
        className="mx-auto max-w-2xl"
      />
    );
  }
  return <DetailView project={project.data} />;
}

function DetailView({ project }: { project: Project }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const requireAuth = useRequireAuth();
  const toggleLike = useToggleLike();
  const toggleBookmark = useToggleBookmark();
  const [submitOpen, setSubmitOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const remove = useMutation({
    mutationFn: () => api.delete(`/projects/${project.id}`),
    onSuccess: () => {
      toast.success("Desafio removido.");
      client.invalidateQueries({ queryKey: ["projects"] });
      client.invalidateQueries({ queryKey: keys.dashboard });
      navigate("/meus-desafios", { replace: true });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: project.title, text: project.summary, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copiado.");
  };

  const owner = project.owner;

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/desafios" className="mb-5 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" /> Desafios
      </Link>

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={project.status} />
          {project.categories.map((c) => (
            <Tag key={c}>{c}</Tag>
          ))}
        </div>
        <h1 className="display mt-4 max-w-4xl text-[28px] leading-[1.1] sm:text-[40px]">{project.title}</h1>
        <p className="mt-3 max-w-3xl text-[17px] text-ink-2">{project.summary}</p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            {owner && <UserChip user={owner} size={40} sub={<span className="flex items-center gap-1.5">Publicado {timeAgo(project.createdAt)}</span>} />}
            <span className="inline-flex items-center gap-1.5 text-[13.5px] text-ink-3">
              <Eye className="size-4" /> {plural(project.views, "visualização", "visualizações")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => requireAuth("curtir desafios") && toggleLike.mutate({ id: project.id, liked: project.liked })}
              aria-pressed={project.liked}
              className={cn(project.liked && "border-danger/40 bg-danger-soft text-danger hover:bg-danger-soft")}
            >
              <Heart className={cn(project.liked && "fill-current")} />
              <span className="numeral">{formatNumber(project.likesCount)}</span>
              <span className="sr-only">curtidas</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => requireAuth("salvar desafios") && toggleBookmark.mutate({ id: project.id, bookmarked: project.bookmarked })}
              aria-pressed={project.bookmarked}
              aria-label={project.bookmarked ? "Remover dos salvos" : "Salvar desafio"}
              className={cn(project.bookmarked && "border-primary/50 bg-primary-soft text-primary")}
            >
              <Bookmark className={cn(project.bookmarked && "fill-current")} />
            </Button>
            <Button variant="outline" size="icon" onClick={share} aria-label="Compartilhar">
              <Share2 />
            </Button>
            {project.isOwner && project.status !== "closed" && (
              <Menu>
                <MenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Mais ações">
                    <MoreHorizontal />
                  </Button>
                </MenuTrigger>
                <MenuContent>
                  <MenuItem asChild>
                    <Link to={`/desafios/${project.id}/editar`}>
                      <Pencil /> Editar desafio
                    </Link>
                  </MenuItem>
                  <MenuSeparator />
                  <MenuItem danger onSelect={() => setDeleteOpen(true)}>
                    <Trash2 /> Remover desafio
                  </MenuItem>
                </MenuContent>
              </Menu>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-8">
          {project.winner && <WinnerBlock project={project} />}
          {project.mySubmission && !project.isOwner && <MySubmissionCard project={project} onEdit={() => setSubmitOpen(true)} />}

          <section aria-labelledby="sobre-desafio">
            <h2 id="sobre-desafio" className="mb-3 text-[19px] font-semibold">
              O desafio
            </h2>
            <RichText text={project.description} />
          </section>

          {project.companyInfo && (
            <section aria-labelledby="sobre-org" className="rounded-2xl bg-surface-2 p-5">
              <h2 id="sobre-org" className="mb-2 flex items-center gap-2 font-semibold">
                <Building2 className="size-4 text-ink-3" /> Sobre {owner?.role === "ong" ? "a organização" : "o negócio"}
              </h2>
              <RichText text={project.companyInfo} className="text-[15px]" />
            </section>
          )}

          {project.files.length > 0 && <FilesBlock project={project} />}

          {project.isOwner && <OwnerSubmissions project={project} />}

          <CommentsBlock project={project} />
        </div>

        <aside className="order-first xl:sticky xl:top-24 xl:order-none xl:self-start">
          <RewardCard project={project} onSubmit={() => setSubmitOpen(true)} />
        </aside>
      </div>

      {project.canSubmit && <SubmissionDialog open={submitOpen} onOpenChange={setSubmitOpen} project={project} />}

      <Dialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Remover este desafio?"
        description="O desafio, os comentários, os anexos e as soluções enviadas serão apagados. Isso não pode ser desfeito."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              <Trash2 /> Remover desafio
            </Button>
          </>
        }
      />
    </div>
  );
}

/* ───────────── Lateral: recompensa e ação principal ───────────── */

function RewardCard({ project, onSubmit }: { project: Project; onSubmit: () => void }) {
  const { user } = useAuth();
  const deadline = deadlineInfo(project.deadline);
  const difficulty = DIFFICULTY[project.difficulty];

  return (
    <Panel className="overflow-hidden">
      <div className={cn("px-5 pt-5 pb-4", project.isPaid ? "bg-reward-soft" : "bg-mint-soft")}>
        <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
          {project.isPaid ? <Trophy className="size-4 text-reward-deep" /> : <HeartHandshake className="size-4 text-mint" />}
          {project.isPaid ? "Recompensa para a solução escolhida" : "Desafio voluntário"}
        </p>
        <p className={cn("numeral mt-1.5 text-[34px] leading-none font-bold", project.isPaid ? "text-reward-deep" : "text-mint")}>
          {project.isPaid && project.reward ? formatBRL(project.reward) : "Impacto social"}
        </p>
        <p className="mt-2 text-[13.5px] text-ink-2">
          + <strong className="numeral">{difficulty.xp} XP</strong> para quem vencer e 25 XP por enviar
        </p>
      </div>

      <dl className="divide-y divide-line px-5">
        <Row label="Dificuldade">
          <DifficultyMeter difficulty={project.difficulty} />
        </Row>
        <Row label="Prazo">
          <span className="text-right">
            <span className="block text-[14px] font-medium">{formatDate(project.deadline)}</span>
            {project.status !== "closed" && <span className={cn("text-xs", deadline.urgent ? "text-ember" : "text-ink-3")}>{deadline.label}</span>}
          </span>
        </Row>
        <Row label="Soluções enviadas">
          <span className="numeral text-[14px] font-semibold">{formatNumber(project.submissionsCount)}</span>
        </Row>
      </dl>

      <div className="px-5 pt-2 pb-4">
        <p className="mb-2 text-[13px] text-ink-3">Tecnologias sugeridas</p>
        <div className="flex flex-wrap gap-1.5">
          {project.technologies.map((t) => (
            <Tag key={t} tone="primary">
              {t}
            </Tag>
          ))}
        </div>
      </div>

      <div className="border-t border-line p-5">
        {project.canSubmit ? (
          <Button size="lg" className="w-full" onClick={onSubmit}>
            {project.mySubmission ? (
              <>
                <Pencil /> Atualizar minha solução
              </>
            ) : (
              <>
                <Send /> Enviar solução
              </>
            )}
          </Button>
        ) : !user ? (
          <Button asChild size="lg" className="w-full">
            <Link to={`/entrar?voltar=${encodeURIComponent(`/desafios/${project.id}`)}`}>
              <LogIn /> Entrar para participar
            </Link>
          </Button>
        ) : project.isOwner ? (
          project.status === "closed" ? (
            <p className="text-center text-[14px] text-ink-3">Desafio encerrado. Obrigado por publicar!</p>
          ) : (
            <Button asChild size="lg" variant={project.submissionsCount ? "reward" : "secondary"} className="w-full">
              <a href="#solucoes">
                <Users /> {project.submissionsCount ? "Avaliar soluções" : "Aguardando soluções"}
              </a>
            </Button>
          )
        ) : project.status !== "open" ? (
          <p className="text-center text-[14px] text-ink-3">{project.status === "closed" ? "Este desafio já tem uma solução vencedora." : "O prazo acabou e a organização está avaliando as soluções."}</p>
        ) : (
          <p className="text-center text-[14px] text-ink-3">Só perfis de dev enviam soluções. Compartilhe com quem possa ajudar!</p>
        )}
      </div>
    </Panel>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-[13.5px] text-ink-3">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/* ───────────── Vencedor e solução do dev ───────────── */

function WinnerBlock({ project }: { project: Project }) {
  const winner = project.winner!;
  return (
    <section className="relative overflow-hidden rounded-2xl border border-reward/60 bg-reward-soft p-5 sm:p-6" aria-labelledby="vencedor">
      <Trophy aria-hidden className="pointer-events-none absolute -top-4 -right-4 size-32 rotate-12 text-reward opacity-25" />
      <h2 id="vencedor" className="flex items-center gap-2 font-semibold text-reward-deep">
        <Trophy className="size-5" /> Solução vencedora
      </h2>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <UserChip user={winner.dev} size={48} sub={<LevelPill level={winner.dev.level} title={winner.dev.levelTitle} />} />
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={winner.repoUrl} target="_blank" rel="noreferrer noopener">
              <GithubIcon /> Código
            </a>
          </Button>
          {winner.demoUrl && (
            <Button asChild variant="outline" size="sm">
              <a href={winner.demoUrl} target="_blank" rel="noreferrer noopener">
                <Globe /> Ver online
              </a>
            </Button>
          )}
        </div>
      </div>
      {winner.feedback && (
        <blockquote className="mt-4 border-l-2 border-reward pl-4 text-[15px] text-ink-2">
          “{winner.feedback}”
          <footer className="mt-1 text-[13px] text-ink-3">{project.owner?.name}</footer>
        </blockquote>
      )}
    </section>
  );
}

function MySubmissionCard({ project, onEdit }: { project: Project; onEdit: () => void }) {
  const s = project.mySubmission!;
  const tone = s.status === "winner" ? "border-reward/60 bg-reward-soft" : s.status === "not_selected" ? "border-line bg-surface-2" : "border-primary/30 bg-primary-soft/50";
  return (
    <section className={cn("rounded-2xl border p-5", tone)} aria-labelledby="minha-solucao">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="minha-solucao" className="flex items-center gap-2 font-semibold">
            {s.status === "winner" ? <Trophy className="size-5 text-reward-deep" /> : <CheckCircle2 className="size-5 text-primary" />}
            {s.status === "winner" ? "Sua solução venceu!" : s.status === "not_selected" ? "Outra solução foi escolhida desta vez" : "Você enviou uma solução"}
          </h2>
          <p className="mt-1 text-[14px] text-ink-3">
            {s.status === "submitted" ? `Atualizada ${timeAgo(s.updatedAt)}. Você pode editar até o prazo.` : s.status === "winner" ? "O case já está no seu portfólio." : "Seu envio ainda conta XP e experiência. Bora para o próximo!"}
          </p>
        </div>
        {project.canSubmit && (
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil /> Editar
          </Button>
        )}
      </div>
      <a href={s.repoUrl} target="_blank" rel="noreferrer noopener" className="mt-3 inline-flex max-w-full items-center gap-1.5 truncate text-[14px] font-medium text-primary hover:underline">
        <GithubIcon className="size-4 shrink-0" /> <span className="truncate">{s.repoUrl}</span>
      </a>
      {s.feedback && <p className="mt-3 rounded-lg bg-surface p-3 text-[14px] text-ink-2">Feedback: {s.feedback}</p>}
    </section>
  );
}

/* ───────────── Anexos ───────────── */

function FilesBlock({ project }: { project: Project }) {
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  return (
    <section aria-labelledby="anexos">
      <h2 id="anexos" className="mb-3 text-[19px] font-semibold">
        Anexos
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {project.files.map((f) => (
          <li key={f.id}>
            <a
              href={`/api/projects/${project.id}/files/${f.id}`}
              download={f.name}
              onClick={(e) => {
                if (!user) {
                  e.preventDefault();
                  requireAuth("baixar anexos");
                }
              }}
              className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-primary/50"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                <FileText className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium">{f.name}</span>
                <span className="text-xs text-ink-3">{formatBytes(f.size)}</span>
              </span>
              <Download className="size-4 shrink-0 text-ink-3" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ───────────── Envio de solução ───────────── */

function SubmissionDialog({ open, onOpenChange, project }: { open: boolean; onOpenChange: (open: boolean) => void; project: Project }) {
  const client = useQueryClient();
  const mine = project.mySubmission;
  const [repoUrl, setRepoUrl] = useState(mine?.repoUrl ?? "");
  const [demoUrl, setDemoUrl] = useState(mine?.demoUrl ?? "");
  const [message, setMessage] = useState(mine?.message ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const refresh = () => {
    client.invalidateQueries({ queryKey: keys.project(project.id) });
    client.invalidateQueries({ queryKey: ["projects"] });
    client.invalidateQueries({ queryKey: keys.mine("submissions") });
    client.invalidateQueries({ queryKey: keys.dashboard });
  };

  const submit = useRewardingMutation(
    () => api.post<{ updated: boolean; rewards: Rewards }>(`/projects/${project.id}/submissions`, { repoUrl, demoUrl, message }),
    {
      onSuccess: (data) => {
        toast.success(data.updated ? "Solução atualizada." : "Solução enviada! Boa sorte.");
        refresh();
        onOpenChange(false);
      },
    },
  );

  const withdraw = useMutation({
    mutationFn: () => api.delete(`/projects/${project.id}/submissions/mine`),
    onSuccess: () => {
      toast.success("Solução retirada.");
      refresh();
      setConfirmWithdraw(false);
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    submit.mutate(undefined, {
      onError: (error) => setErrors(error instanceof ApiError && error.fields ? error.fields : { root: errorMessage(error) }),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={mine ? "Atualizar solução" : "Enviar solução"}
      description="Compartilhe o repositório com o código e conte o que você entregou. A organização vê todas as soluções e escolhe a vencedora."
      className="max-w-xl"
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Link do repositório" error={errors.repoUrl} hint="GitHub, GitLab ou similar. Deixe o repositório público.">
          {(p) => <Input {...p} type="url" icon={<GithubIcon />} value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/voce/projeto" autoFocus />}
        </Field>
        <Field label="Link da versão online" optional error={errors.demoUrl}>
          {(p) => <Input {...p} type="url" icon={<ExternalLink />} value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} placeholder="https://projeto.vercel.app" />}
        </Field>
        <Field label="O que você entregou" error={errors.message} hint={`${message.trim().length}/3000. Explique as decisões, como rodar e o que ficaria para uma próxima versão.`}>
          {(p) => <Textarea {...p} value={message} onChange={(e) => setMessage(e.target.value)} rows={6} maxLength={3000} />}
        </Field>
        {errors.root && (
          <p className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[14px] font-medium text-danger" role="alert">
            {errors.root}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
          {mine ? (
            confirmWithdraw ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-ink-2">Retirar mesmo?</span>
                <Button type="button" size="sm" variant="danger" loading={withdraw.isPending} onClick={() => withdraw.mutate()}>
                  Sim, retirar
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmWithdraw(false)}>
                  Não
                </Button>
              </div>
            ) : (
              <Button type="button" variant="ghost" className="text-danger" onClick={() => setConfirmWithdraw(true)}>
                <Undo2 /> Retirar solução
              </Button>
            )
          ) : (
            <span className="text-[13px] text-ink-3">Vale +25 XP no primeiro envio.</span>
          )}
          <Button type="submit" loading={submit.isPending}>
            <Send /> {mine ? "Salvar alterações" : "Enviar solução"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/* ───────────── Soluções recebidas (dono) ───────────── */

function OwnerSubmissions({ project }: { project: Project }) {
  const submissions = useSubmissions(project.id, true);
  const [choosing, setChoosing] = useState<Submission | null>(null);
  const items = submissions.data?.items ?? [];

  return (
    <section id="solucoes" className="scroll-mt-24" aria-labelledby="solucoes-titulo">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 id="solucoes-titulo" className="text-[19px] font-semibold">
            Soluções recebidas
          </h2>
          <p className="text-sm text-ink-3">Só você vê esta lista. {project.status !== "closed" && "Escolha a vencedora quando estiver pronto(a)."}</p>
        </div>
        <span className="numeral text-sm font-semibold text-ink-3">{items.length}</span>
      </div>
      {submissions.isPending ? (
        <Skeleton className="h-32 rounded-2xl" />
      ) : items.length === 0 ? (
        <EmptyState icon={<Users />} title="Nenhuma solução ainda" description="Compartilhe o desafio para atrair mais devs. Avisamos você quando a primeira chegar." />
      ) : (
        <ul className="space-y-3">
          {items.map((s) => (
            <li key={s.id} className={cn("rounded-2xl border bg-surface p-5", s.status === "winner" ? "border-reward/60" : "border-line")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                {s.dev && <UserChip user={s.dev} size={40} sub={`Enviada ${timeAgo(s.createdAt)}`} />}
                <div className="flex items-center gap-2">
                  {s.dev && <LevelPill level={s.dev.level} title={s.dev.levelTitle} />}
                  {s.status === "winner" && (
                    <Tag tone="reward">
                      <Trophy /> Vencedora
                    </Tag>
                  )}
                </div>
              </div>
              <p className="mt-3 text-[15px] whitespace-pre-line text-ink-2">{s.message}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={s.repoUrl} target="_blank" rel="noreferrer noopener">
                    <GithubIcon /> Código
                  </a>
                </Button>
                {s.demoUrl && (
                  <Button asChild variant="outline" size="sm">
                    <a href={s.demoUrl} target="_blank" rel="noreferrer noopener">
                      <Globe /> Ver online
                    </a>
                  </Button>
                )}
                {project.status !== "closed" && (
                  <Button variant="reward" size="sm" className="sm:ml-auto" onClick={() => setChoosing(s)}>
                    <Trophy /> Escolher como vencedora
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {choosing && <WinnerDialog project={project} submission={choosing} onClose={() => setChoosing(null)} />}
    </section>
  );
}

function WinnerDialog({ project, submission, onClose }: { project: Project; submission: Submission; onClose: () => void }) {
  const client = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const choose = useRewardingMutation(() => api.post<{ rewards: Rewards }>(`/projects/${project.id}/winner`, { submissionId: submission.id, feedback: feedback.trim() || undefined }), {
    onSuccess: () => {
      toast.success("Vencedora escolhida! Avisamos todos os participantes.");
      client.invalidateQueries({ queryKey: keys.project(project.id) });
      client.invalidateQueries({ queryKey: keys.submissions(project.id) });
      client.invalidateQueries({ queryKey: ["projects"] });
      client.invalidateQueries({ queryKey: keys.dashboard });
      onClose();
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Confirmar solução vencedora"
      description={`A solução de ${submission.dev?.name ?? "este dev"} vai encerrar o desafio. ${project.isPaid && project.reward ? `Combine o pagamento de ${formatBRL(project.reward)} diretamente com a pessoa.` : ""} Essa escolha não pode ser desfeita.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="reward" loading={choose.isPending} onClick={() => choose.mutate(undefined, { onError: (e) => toast.error(errorMessage(e)) })}>
            <Trophy /> Confirmar vencedora
          </Button>
        </>
      }
    >
      <Field label="Recado para quem venceu" optional hint="Aparece no desafio e no portfólio da pessoa.">
        {(p) => <Textarea {...p} value={feedback} onChange={(e) => setFeedback(e.target.value)} maxLength={1000} rows={4} placeholder="O que fez essa solução se destacar?" />}
      </Field>
    </Dialog>
  );
}

/* ───────────── Comentários ───────────── */

function CommentsBlock({ project }: { project: Project }) {
  const comments = useComments(project.id);
  const { user } = useAuth();
  const total = comments.data?.total ?? project.commentsCount;

  return (
    <section aria-labelledby="comentarios">
      <h2 id="comentarios" className="mb-4 flex items-center gap-2 text-[19px] font-semibold">
        <MessageCircle className="size-5 text-ink-3" /> Perguntas e comentários <span className="numeral text-base text-ink-3">{total}</span>
      </h2>
      {user ? (
        <CommentForm projectId={project.id} />
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-line-strong p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[15px] text-ink-2">Tem alguma dúvida sobre o desafio? Entre para perguntar.</p>
          <Button asChild variant="outline" size="sm">
            <Link to={`/entrar?voltar=${encodeURIComponent(`/desafios/${project.id}`)}`}>Entrar para comentar</Link>
          </Button>
        </div>
      )}
      <div className="mt-6">
        {comments.isPending ? (
          <div className="space-y-4">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : comments.data && comments.data.items.length === 0 ? (
          <p className="py-6 text-center text-[15px] text-ink-3">Ninguém comentou ainda. Faça a primeira pergunta!</p>
        ) : (
          <ul className="space-y-5">
            {comments.data?.items.map((c) => (
              <CommentNode key={c.id} comment={c} projectId={project.id} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function CommentForm({ projectId, parentId, onDone, autoFocus }: { projectId: number; parentId?: number; onDone?: () => void; autoFocus?: boolean }) {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const post = useRewardingMutation(() => api.post<{ rewards: Rewards }>(`/projects/${projectId}/comments`, { content, parentId }), {
    invalidate: [[...keys.comments(projectId)], [...keys.project(projectId)]],
    onSuccess: () => {
      setContent("");
      onDone?.();
    },
  });
  if (!user) return null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (content.trim().length >= 2) post.mutate(undefined, { onError: (err) => toast.error(errorMessage(err)) });
      }}
      className="flex gap-3"
    >
      <span className="hidden shrink-0 sm:block">
        <Avatar name={user.name} src={user.avatarUrl} size={parentId ? 32 : 40} square={user.role !== "dev"} />
      </span>
      <div className="min-w-0 flex-1">
        <label htmlFor={`comentario-${parentId ?? "novo"}`} className="sr-only">
          {parentId ? "Sua resposta" : "Seu comentário"}
        </label>
        <Textarea
          id={`comentario-${parentId ?? "novo"}`}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={parentId ? "Escreva uma resposta" : "Pergunte algo ou deixe uma sugestão"}
          className="min-h-20"
          maxLength={2000}
          autoFocus={autoFocus}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
          }}
        />
        <div className="mt-2 flex items-center justify-end gap-2">
          {onDone && (
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>
              Cancelar
            </Button>
          )}
          <Button type="submit" size="sm" loading={post.isPending} disabled={content.trim().length < 2}>
            {parentId ? "Responder" : "Comentar"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function CommentNode({ comment, projectId, isReply }: { comment: CommentItem; projectId: number; isReply?: boolean }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [replying, setReplying] = useState(false);
  const remove = useMutation({
    mutationFn: () => api.delete(`/comments/${comment.id}`),
    onSuccess: () => {
      toast.success("Comentário removido.");
      client.invalidateQueries({ queryKey: keys.comments(projectId) });
      client.invalidateQueries({ queryKey: keys.project(projectId) });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const author = comment.author;

  return (
    <li>
      <div className="flex gap-3">
        {author ? <Avatar name={author.name} src={author.avatarUrl} size={isReply ? 32 : 40} square={author.role !== "dev"} /> : <div className={cn("shrink-0 rounded-full bg-surface-3", isReply ? "size-8" : "size-10")} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {author ? (
              <Link to={`/u/${author.username}`} className="text-[14.5px] font-semibold hover:text-primary">
                {author.name}
              </Link>
            ) : (
              <span className="text-[14.5px] font-semibold text-ink-3">Conta removida</span>
            )}
            {comment.isProjectOwner && <Tag tone="primary">Autor do desafio</Tag>}
            {author && author.role !== "dev" && !comment.isProjectOwner && <RoleTag role={author.role} />}
            <span className="text-[13px] text-ink-3">{timeAgo(comment.createdAt)}</span>
          </div>
          {comment.isDeleted ? (
            <p className="mt-1 text-[15px] text-ink-3 italic">Comentário removido.</p>
          ) : (
            <p className="mt-1 text-[15px] break-words whitespace-pre-line text-ink-2">{comment.content}</p>
          )}
          {!comment.isDeleted && (
            <div className="mt-1.5 flex items-center gap-1">
              {user && !isReply && (
                <button type="button" onClick={() => setReplying((v) => !v)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] font-medium text-ink-3 hover:bg-surface-2 hover:text-ink">
                  <Reply className="size-3.5" /> Responder
                </button>
              )}
              {comment.canDelete && (
                <button type="button" onClick={() => remove.mutate()} disabled={remove.isPending} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[13px] font-medium text-ink-3 hover:bg-danger-soft hover:text-danger">
                  <Trash2 className="size-3.5" /> Remover
                </button>
              )}
            </div>
          )}
          {replying && (
            <div className="mt-3">
              <CommentForm projectId={projectId} parentId={comment.id} onDone={() => setReplying(false)} autoFocus />
            </div>
          )}
          {comment.replies && comment.replies.length > 0 && (
            <ul className="mt-4 space-y-4 border-l-2 border-line pl-4">
              {comment.replies.map((r) => (
                <CommentNode key={r.id} comment={r} projectId={projectId} isReply />
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="h-6 w-1/2" />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}

