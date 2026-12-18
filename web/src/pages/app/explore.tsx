import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight, Plus, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import { ProjectTicket, ProjectTicketSkeleton } from "@/components/domain/project-ticket";
import { PageHeader } from "@/layouts/app-layout";
import { useAuth } from "@/lib/auth";
import { DIFFICULTY, SORT_OPTIONS } from "@/lib/constants";
import { plural } from "@/lib/format";
import { useProjectMeta, useProjects, type ProjectFilters } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { useTitle } from "@/lib/use-title";

const STATUS_OPTIONS = [
  { value: "open", label: "Abertos" },
  { value: "reviewing", label: "Em avaliação" },
  { value: "closed", label: "Encerrados" },
  { value: "todos", label: "Todos" },
] as const;

type StatusValue = (typeof STATUS_OPTIONS)[number]["value"];

const FILTER_KEYS = ["type", "difficulty", "orgType", "category", "tech"] as const;

export default function Explore() {
  useTitle("Desafios");
  const { isOrg } = useAuth();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const meta = useProjectMeta();

  const status = (params.get("status") as StatusValue) || "open";
  const page = Math.max(1, Number(params.get("pagina")) || 1);

  const update = (patch: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (resetPage) next.delete("pagina");
    setParams(next, { replace: true });
  };

  // Busca com espera curta, para não disparar uma requisição a cada tecla.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== search.trim()) update({ q: search.trim() || null });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filters: ProjectFilters = useMemo(
    () => ({
      q: params.get("q") || undefined,
      status: status === "todos" ? undefined : status,
      type: (params.get("type") as ProjectFilters["type"]) || undefined,
      difficulty: params.get("difficulty") || undefined,
      orgType: (params.get("orgType") as ProjectFilters["orgType"]) || undefined,
      category: params.get("category") || undefined,
      tech: params.get("tech") || undefined,
      sort: params.get("sort") || "recent",
      page,
      pageSize: 12,
    }),
    [params, status, page],
  );

  const projects = useProjects(filters);
  const activeFilters = FILTER_KEYS.filter((k) => params.get(k)).length;
  const hasAny = activeFilters > 0 || Boolean(params.get("q"));

  const clearAll = () => {
    setSearch("");
    const next = new URLSearchParams();
    if (params.get("status")) next.set("status", params.get("status")!);
    if (params.get("sort")) next.set("sort", params.get("sort")!);
    setParams(next, { replace: true });
  };

  const data = projects.data;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Desafios"
        description="Problemas reais de pequenos negócios e ONGs. Escolha um, envie sua solução e ganhe XP, portfólio e prêmios."
        action={
          isOrg && (
            <Button asChild>
              <Link to="/desafios/novo">
                <Plus /> Publicar desafio
              </Link>
            </Button>
          )
        }
      />

      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex-1">
            <label htmlFor="busca" className="sr-only">
              Buscar desafios
            </label>
            <div className="relative">
              <Input
                id="busca"
                type="search"
                icon={<Search />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por título, tecnologia ou categoria"
                className="pr-10"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink" aria-label="Limpar busca">
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="md:hidden" onClick={() => setFiltersOpen((v) => !v)} aria-expanded={filtersOpen} aria-controls="filtros">
              <SlidersHorizontal /> Filtros
              {activeFilters > 0 && <span className="numeral grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-ink">{activeFilters}</span>}
            </Button>
            <label htmlFor="ordem" className="sr-only">
              Ordenar por
            </label>
            <Select id="ordem" value={filters.sort} onChange={(e) => update({ sort: e.target.value === "recent" ? null : e.target.value })} className="min-w-[190px]">
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <Segmented<StatusValue> label="Situação do desafio" value={status} onChange={(v) => update({ status: v === "open" ? null : v })} options={[...STATUS_OPTIONS]} />
        </div>

        <div id="filtros" className={cn("grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5", !filtersOpen && "hidden md:grid")}>
          <FilterSelect label="Tipo" value={params.get("type")} onChange={(v) => update({ type: v })} options={[{ value: "paid", label: "Com recompensa" }, { value: "volunteer", label: "Voluntário" }]} />
          <FilterSelect label="Dificuldade" value={params.get("difficulty")} onChange={(v) => update({ difficulty: v })} options={Object.entries(DIFFICULTY).map(([value, d]) => ({ value, label: d.label }))} />
          <FilterSelect label="Quem publicou" value={params.get("orgType")} onChange={(v) => update({ orgType: v })} options={[{ value: "mei", label: "Pequenos negócios" }, { value: "ong", label: "ONGs" }]} />
          <FilterSelect label="Categoria" value={params.get("category")} onChange={(v) => update({ category: v })} options={(meta.data?.categories ?? []).map((c) => ({ value: c.name, label: `${c.name} (${c.count})` }))} />
          <FilterSelect label="Tecnologia" value={params.get("tech")} onChange={(v) => update({ tech: v })} options={(meta.data?.technologies ?? []).map((t) => ({ value: t.name, label: `${t.name} (${t.count})` }))} />
        </div>
      </div>

      <div className="mt-6 mb-4 flex min-h-8 items-center justify-between gap-3" aria-live="polite">
        <p className="text-[14.5px] text-ink-3">
          {data ? (
            <>
              <strong className="font-semibold text-ink">{plural(data.total, "desafio", "desafios")}</strong>
              {params.get("q") && <> para “{params.get("q")}”</>}
            </>
          ) : (
            "Buscando desafios…"
          )}
        </p>
        {hasAny && (
          <Button variant="ghost" size="sm" onClick={clearAll}>
            <X /> Limpar filtros
          </Button>
        )}
      </div>

      {projects.isPending ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <ProjectTicketSkeleton key={i} />
          ))}
        </div>
      ) : projects.isError ? (
        <EmptyState icon={<SearchX />} title="Não foi possível carregar os desafios" description="Verifique sua conexão e tente de novo." action={<Button onClick={() => projects.refetch()}>Tentar de novo</Button>} />
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={<SearchX />}
          title="Nenhum desafio encontrado"
          description={hasAny ? "Tente outras palavras ou remova alguns filtros." : "Ainda não há desafios nesta situação. Veja os encerrados para se inspirar."}
          action={
            hasAny ? (
              <Button variant="outline" onClick={clearAll}>
                Limpar filtros
              </Button>
            ) : (
              <Button variant="outline" onClick={() => update({ status: "todos" })}>
                Ver todos os desafios
              </Button>
            )
          }
        />
      ) : (
        data && (
          <>
            <div className={cn("grid gap-4 transition-opacity xl:grid-cols-2", projects.isPlaceholderData && "opacity-60")}>
              {data.items.map((p) => (
                <ProjectTicket key={p.id} project={p} />
              ))}
            </div>
            {data.totalPages > 1 && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => { update({ pagina: p === 1 ? null : String(p) }, false); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
          </>
        )
      )}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string | null; onChange: (v: string | null) => void; options: { value: string; label: string }[] }) {
  return (
    <Select aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={cn("h-10 text-[14px]", value && "border-primary/60 bg-primary-soft/40 font-medium")}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}

function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-8 flex items-center justify-center gap-1" aria-label="Paginação">
      <Button variant="ghost" size="icon" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Página anterior">
        <ChevronLeft />
      </Button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="px-1 text-ink-3">…</span>}
          <Button variant={p === page ? "primary" : "ghost"} size="icon" onClick={() => onChange(p)} aria-current={p === page ? "page" : undefined} aria-label={`Página ${p}`}>
            <span className="numeral text-sm">{p}</span>
          </Button>
        </span>
      ))}
      <Button variant="ghost" size="icon" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Próxima página">
        <ChevronRight />
      </Button>
    </nav>
  );
}
