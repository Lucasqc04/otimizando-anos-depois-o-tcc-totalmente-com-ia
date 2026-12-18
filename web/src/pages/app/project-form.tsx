import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addDays, format } from "date-fns";
import { ArrowLeft, FileText, HeartHandshake, Paperclip, Save, Send, Trash2, Trophy, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { EmptyState, Panel, Skeleton } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { TagInput } from "@/components/ui/tag-input";
import { ProjectTicket } from "@/components/domain/project-ticket";
import { PageHeader } from "@/layouts/app-layout";
import { ApiError, api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CATEGORY_SUGGESTIONS, DIFFICULTY, TECH_SUGGESTIONS } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { keys, useProject, useProjectMeta, useRewardingMutation } from "@/lib/queries";
import type { Difficulty, ProjectCard, ProjectDetail, ProjectFile, Rewards } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useTitle } from "@/lib/use-title";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.svg,.zip,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.fig,.json";
const MAX_FILES = 10;
const MAX_SIZE = 10 * 1024 * 1024;
const minDeadline = () => format(addDays(new Date(), 2), "yyyy-MM-dd");

const schema = z
  .object({
    title: z.string().trim().min(8, "Use pelo menos 8 caracteres no título.").max(120, "Use no máximo 120 caracteres."),
    summary: z.string().trim().min(20, "Resuma o desafio em pelo menos 20 caracteres.").max(240, "Use no máximo 240 caracteres."),
    description: z.string().trim().min(60, "Descreva o desafio com pelo menos 60 caracteres.").max(8000, "Use no máximo 8000 caracteres."),
    companyInfo: z.string().trim().max(2000, "Use no máximo 2000 caracteres."),
    categories: z.array(z.string()).min(1, "Escolha pelo menos uma categoria.").max(6),
    technologies: z.array(z.string()).min(1, "Informe pelo menos uma tecnologia.").max(10),
    isPaid: z.boolean(),
    reward: z.string(),
    difficulty: z.enum(["iniciante", "intermediario", "avancado"]),
    deadline: z.string().min(1, "Informe o prazo."),
  })
  .refine((d) => !d.isPaid || Number(d.reward.replace(",", ".")) >= 50, { path: ["reward"], message: "Desafios pagos precisam de recompensa de pelo menos R$ 50." });

type Values = z.infer<typeof schema>;

export default function ProjectForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const project = useProject(editing ? Number(id) : NaN);
  useTitle(editing ? "Editar desafio" : "Publicar desafio");

  if (!editing) return <FormView />;
  if (project.isPending) return <Skeleton className="mx-auto h-[600px] max-w-6xl rounded-2xl" />;
  if (project.isError || !project.data) return <EmptyState icon={<FileText />} title="Desafio não encontrado" action={<Button asChild variant="outline"><Link to="/meus-desafios">Voltar</Link></Button>} />;
  if (!project.data.isOwner) return <Navigate to={`/desafios/${id}`} replace />;
  if (project.data.status === "closed") {
    return (
      <EmptyState
        className="mx-auto max-w-2xl"
        icon={<Trophy />}
        title="Desafio encerrado"
        description="Desafios com vencedor fazem parte do portfólio de quem venceu e não podem mais ser editados."
        action={<Button asChild variant="outline"><Link to={`/desafios/${id}`}>Ver desafio</Link></Button>}
      />
    );
  }
  return <FormView project={project.data} />;
}

function FormView({ project }: { project?: ProjectDetail }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const meta = useProjectMeta();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<File[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>(project?.files ?? []);
  const [uploading, setUploading] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: project
      ? {
          title: project.title,
          summary: project.summary,
          description: project.description,
          companyInfo: project.companyInfo ?? "",
          categories: project.categories,
          technologies: project.technologies,
          isPaid: project.isPaid,
          reward: project.reward ? String(project.reward) : "",
          difficulty: project.difficulty,
          deadline: format(new Date(project.deadline), "yyyy-MM-dd"),
        }
      : {
          title: "",
          summary: "",
          description: "",
          companyInfo: "",
          categories: [],
          technologies: [],
          isPaid: user?.role === "mei",
          reward: "",
          difficulty: "iniciante",
          deadline: format(addDays(new Date(), 21), "yyyy-MM-dd"),
        },
  });
  const { errors } = form.formState;
  const values = form.watch();

  // Aviso ao sair com alterações não salvas.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (form.formState.isDirty && !form.formState.isSubmitSuccessful) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [form.formState.isDirty, form.formState.isSubmitSuccessful]);

  const categorySuggestions = useMemo(() => Array.from(new Set([...CATEGORY_SUGGESTIONS, ...(meta.data?.categories.map((c) => c.name) ?? [])])), [meta.data]);
  const techSuggestions = useMemo(() => Array.from(new Set([...TECH_SUGGESTIONS, ...(meta.data?.technologies.map((t) => t.name) ?? [])])), [meta.data]);

  const uploadFiles = async (projectId: number, list: File[]) => {
    if (list.length === 0) return [];
    const body = new FormData();
    list.forEach((f) => body.append("files", f));
    const data = await api.post<{ files: ProjectFile[] }>(`/projects/${projectId}/files`, body);
    return data.files;
  };

  const save = useRewardingMutation(
    async (v: Values) => {
      const payload = {
        ...v,
        companyInfo: v.companyInfo || null,
        reward: v.isPaid ? Number(v.reward.replace(",", ".")) : null,
        deadline: new Date(`${v.deadline}T23:59:00`).toISOString(),
      };
      if (project) {
        await api.patch(`/projects/${project.id}`, payload);
        return { id: project.id } as { id: number; rewards?: Rewards };
      }
      return api.post<{ id: number; rewards: Rewards }>("/projects", payload);
    },
    {
      onSuccess: async (data) => {
        if (!project && pending.length) {
          try {
            await uploadFiles(data.id, pending);
          } catch (error) {
            toast.error(`Desafio publicado, mas os anexos falharam: ${errorMessage(error)}`);
          }
        }
        client.invalidateQueries({ queryKey: ["projects"] });
        client.invalidateQueries({ queryKey: keys.project(data.id) });
        client.invalidateQueries({ queryKey: keys.dashboard });
        client.invalidateQueries({ queryKey: keys.mine("projects") });
        client.invalidateQueries({ queryKey: keys.meta });
        toast.success(project ? "Alterações salvas." : "Desafio publicado! Avisaremos quando chegarem soluções.");
        navigate(`/desafios/${data.id}`);
      },
    },
  );

  const onSubmit = (v: Values) =>
    save.mutate(v, {
      onError: (error) => {
        if (error instanceof ApiError && error.fields) {
          for (const [key, message] of Object.entries(error.fields)) form.setError(key as keyof Values, { message });
          toast.error("Revise os campos destacados.");
        } else if (error instanceof ApiError && error.code === "DEADLINE") {
          form.setError("deadline", { message: error.message });
        } else toast.error(errorMessage(error));
      },
    });

  const pickFiles = async (list: FileList | null) => {
    if (!list) return;
    const chosen = Array.from(list);
    const tooBig = chosen.filter((f) => f.size > MAX_SIZE);
    if (tooBig.length) toast.error(`Arquivos acima de 10 MB foram ignorados: ${tooBig.map((f) => f.name).join(", ")}`);
    const valid = chosen.filter((f) => f.size <= MAX_SIZE);
    const room = MAX_FILES - files.length - pending.length;
    if (valid.length > room) toast(`Cada desafio aceita até ${MAX_FILES} arquivos.`);
    const accepted = valid.slice(0, Math.max(0, room));
    if (fileInput.current) fileInput.current.value = "";
    if (!accepted.length) return;

    if (project) {
      setUploading(true);
      try {
        // O servidor aceita até 5 por envio.
        for (let i = 0; i < accepted.length; i += 5) {
          const uploaded = await uploadFiles(project.id, accepted.slice(i, i + 5));
          setFiles((old) => [...old, ...uploaded]);
        }
        client.invalidateQueries({ queryKey: keys.project(project.id) });
        toast.success("Anexos enviados.");
      } catch (error) {
        toast.error(errorMessage(error));
      } finally {
        setUploading(false);
      }
    } else {
      setPending((old) => [...old, ...accepted].slice(0, 5));
      if (pending.length + accepted.length > 5) toast("Na publicação, envie até 5 anexos. Depois você pode adicionar mais.");
    }
  };

  const removeFile = async (file: ProjectFile) => {
    if (!project) return;
    try {
      await api.delete(`/projects/${project.id}/files/${file.id}`);
      setFiles((old) => old.filter((f) => f.id !== file.id));
      client.invalidateQueries({ queryKey: keys.project(project.id) });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const preview: ProjectCard = {
    id: project?.id ?? 0,
    title: values.title || "Título do seu desafio",
    summary: values.summary || "Um resumo curto do problema aparece aqui, para quem está explorando os desafios.",
    categories: values.categories,
    technologies: values.technologies,
    isPaid: values.isPaid,
    reward: values.isPaid ? Number(values.reward.replace(",", ".")) || null : null,
    difficulty: values.difficulty,
    deadline: values.deadline ? new Date(`${values.deadline}T23:59:00`).toISOString() : new Date().toISOString(),
    status: "open",
    likesCount: project?.likesCount ?? 0,
    commentsCount: project?.commentsCount ?? 0,
    submissionsCount: project?.submissionsCount ?? 0,
    views: 0,
    createdAt: project?.createdAt ?? new Date().toISOString(),
    owner: user,
    liked: false,
    bookmarked: false,
    submitted: false,
  };

  const counter = (value: string, max: number) => (
    <span className={cn("numeral", value.length > max && "text-danger")}>
      {value.length}/{max}
    </span>
  );

  return (
    <div className="mx-auto max-w-6xl">
      <Link to={project ? `/desafios/${project.id}` : "/meus-desafios"} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" /> {project ? "Voltar ao desafio" : "Meus desafios"}
      </Link>
      <PageHeader
        title={project ? "Editar desafio" : "Publicar desafio"}
        description={project ? "Ajuste o que for preciso. Quem já enviou solução continua com o envio salvo." : "Conte o problema com clareza. Quanto melhor a descrição, melhores as soluções que você recebe."}
      />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <Panel className="space-y-5 p-5 sm:p-6">
            <h2 className="text-[17px] font-semibold">O básico</h2>
            <Field label="Título" error={errors.title?.message} hint={counter(values.title, 120)}>
              {(p) => <Input {...p} {...form.register("title")} placeholder="Ex.: Site de pedidos com cardápio digital para a padaria" maxLength={140} />}
            </Field>
            <Field label="Resumo" error={errors.summary?.message} hint={<>Aparece no card do desafio. {counter(values.summary, 240)}</>}>
              {(p) => <Textarea {...p} {...form.register("summary")} rows={2} className="min-h-0" maxLength={260} placeholder="Em uma ou duas frases: qual é o problema e o que você espera receber?" />}
            </Field>
            <Field label="Categorias" error={errors.categories?.message} hint="Até 6. Ajuda os devs a encontrarem seu desafio.">
              {(p) => (
                <Controller
                  control={form.control}
                  name="categories"
                  render={({ field }) => <TagInput id={p.id} value={field.value} onChange={field.onChange} suggestions={categorySuggestions} max={6} invalid={p["aria-invalid"]} describedBy={p["aria-describedby"]} placeholder="Ex.: E-commerce" />}
                />
              )}
            </Field>
          </Panel>

          <Panel className="space-y-5 p-5 sm:p-6">
            <h2 className="text-[17px] font-semibold">Detalhes</h2>
            <Field
              label="Descrição completa"
              error={errors.description?.message}
              hint={
                <>
                  Use <code className="rounded bg-surface-2 px-1">## Título</code>, <code className="rounded bg-surface-2 px-1">- item</code> e <code className="rounded bg-surface-2 px-1">**negrito**</code> para organizar. {counter(values.description, 8000)}
                </>
              }
            >
              {(p) => (
                <Textarea
                  {...p}
                  {...form.register("description")}
                  rows={12}
                  placeholder={"## Contexto\nQuem é o seu público e como funciona hoje.\n\n## O que precisamos\n- Funcionalidade 1\n- Funcionalidade 2\n\n## Como vamos avaliar\nO que faz uma solução ser a melhor para você."}
                />
              )}
            </Field>
            <Field label="Tecnologias sugeridas" error={errors.technologies?.message} hint="Até 10. Se não souber, informe o que você já usa (ex.: WordPress, Instagram).">
              {(p) => (
                <Controller
                  control={form.control}
                  name="technologies"
                  render={({ field }) => <TagInput id={p.id} value={field.value} onChange={field.onChange} suggestions={techSuggestions} max={10} invalid={p["aria-invalid"]} describedBy={p["aria-describedby"]} placeholder="Ex.: React" />}
                />
              )}
            </Field>
            <Field label={user?.role === "ong" ? "Sobre a organização" : "Sobre o negócio"} optional error={errors.companyInfo?.message}>
              {(p) => <Textarea {...p} {...form.register("companyInfo")} rows={3} placeholder="O que vocês fazem, há quanto tempo e para quem." />}
            </Field>
          </Panel>

          <Panel className="space-y-5 p-5 sm:p-6">
            <h2 className="text-[17px] font-semibold">Recompensa, dificuldade e prazo</h2>
            <div className="space-y-2">
              <p className="text-sm font-semibold">Tipo de desafio</p>
              <Controller
                control={form.control}
                name="isPaid"
                render={({ field }) => (
                  <Segmented<"paid" | "volunteer">
                    label="Tipo de desafio"
                    value={field.value ? "paid" : "volunteer"}
                    onChange={(v) => field.onChange(v === "paid")}
                    options={[
                      { value: "paid", label: "Com recompensa" },
                      { value: "volunteer", label: "Voluntário" },
                    ]}
                  />
                )}
              />
              <p className="flex items-start gap-1.5 text-[13.5px] text-ink-3">
                {values.isPaid ? <Trophy className="mt-0.5 size-4 shrink-0 text-reward-deep" /> : <HeartHandshake className="mt-0.5 size-4 shrink-0 text-mint" />}
                {values.isPaid ? "Você combina o pagamento direto com quem vencer. A HastyDEV não cobra taxa." : "Ideal para ONGs e projetos sociais. Devs ganham XP, portfólio e a chance de ajudar uma causa."}
              </p>
            </div>
            {values.isPaid && (
              <Field label="Valor da recompensa" error={errors.reward?.message} hint="Mínimo de R$ 50.">
                {(p) => (
                  <div className="relative max-w-60">
                    <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15px] font-medium text-ink-3">R$</span>
                    <Input {...p} {...form.register("reward")} inputMode="decimal" className="numeral pl-10" placeholder="500" />
                  </div>
                )}
              </Field>
            )}
            <div className="space-y-2">
              <p className="text-sm font-semibold">Dificuldade</p>
              <Controller
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <Segmented<Difficulty> label="Dificuldade" value={field.value} onChange={field.onChange} options={Object.entries(DIFFICULTY).map(([value, d]) => ({ value: value as Difficulty, label: d.label }))} />
                )}
              />
              <p className="text-[13.5px] text-ink-3">Quem vencer ganha {DIFFICULTY[values.difficulty].xp} XP. Desafios mais difíceis atraem devs mais experientes.</p>
            </div>
            <Field label="Prazo para envio" error={errors.deadline?.message} hint="Pelo menos 2 dias. Para projetos completos, recomendamos 3 a 4 semanas.">
              {(p) => <Input {...p} {...form.register("deadline")} type="date" min={minDeadline()} className="max-w-60" />}
            </Field>
          </Panel>

          <Panel className="space-y-4 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[17px] font-semibold">Anexos</h2>
                <p className="mt-0.5 text-sm text-ink-3">Logo, fotos, planilhas ou referências. Até 10 arquivos de 10 MB. Só quem tem conta consegue baixar.</p>
              </div>
              <Button type="button" variant="outline" size="sm" loading={uploading} onClick={() => fileInput.current?.click()}>
                <Upload /> Adicionar
              </Button>
              <input ref={fileInput} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => pickFiles(e.target.files)} />
            </div>
            {files.length + pending.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void pickFiles(e.dataTransfer.files);
                }}
                className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-8 text-center text-[14px] text-ink-3 transition-colors hover:border-primary/60 hover:bg-primary-soft/30"
              >
                <Paperclip className="size-5" />
                Arraste arquivos ou clique para escolher
              </button>
            ) : (
              <ul className="space-y-2">
                {files.map((f) => (
                  <FileRow key={`f${f.id}`} name={f.name} size={f.size} onRemove={() => removeFile(f)} />
                ))}
                {pending.map((f, i) => (
                  <FileRow key={`p${i}`} name={f.name} size={f.size} hint="Será enviado ao publicar" onRemove={() => setPending((old) => old.filter((_, j) => j !== i))} />
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <p className="mb-3 text-sm font-semibold text-ink-3">Pré-visualização</p>
          <div className="pointer-events-none select-none" aria-hidden>
            <ProjectTicket project={preview} />
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <Button type="submit" size="lg" loading={save.isPending}>
              {project ? (
                <>
                  <Save /> Salvar alterações
                </>
              ) : (
                <>
                  <Send /> Publicar desafio
                </>
              )}
            </Button>
            {!project && <p className="text-center text-[13px] text-ink-3">Publicar rende +20 XP para sua organização.</p>}
          </div>
        </aside>
      </form>
    </div>
  );
}

function FileRow({ name, size, hint, onRemove }: { name: string; size: number; hint?: string; onRemove: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-line p-3">
      <FileText className="size-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium">{name}</span>
        <span className="text-xs text-ink-3">
          {formatBytes(size)}
          {hint && `, ${hint.toLowerCase()}`}
        </span>
      </span>
      <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label={`Remover ${name}`}>
        <Trash2 />
      </Button>
    </li>
  );
}
