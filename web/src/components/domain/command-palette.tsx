import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Command } from "cmdk";
import { Dialog as D } from "radix-ui";
import { useQuery } from "@tanstack/react-query";
import { Bell, Bookmark, Compass, FileText, LayoutDashboard, LoaderCircle, Medal, Moon, PlusCircle, Search, Send, Settings, UserRound } from "lucide-react";
import { api, qs } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import type { Paginated, ProjectCard } from "@/lib/types";
import { formatBRL } from "@/lib/format";
import { Kbd } from "@/components/ui/misc";

function useDebounced<T>(value: T, delay = 220) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const { user, isOrg } = useAuth();
  const { toggle } = useTheme();
  const [search, setSearch] = useState("");
  const term = useDebounced(search.trim());

  const results = useQuery({
    queryKey: ["palette", term],
    queryFn: () => api.get<Paginated<ProjectCard>>(`/projects${qs({ q: term, pageSize: 6 })}`),
    enabled: open && term.length >= 2,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  const item = "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] text-ink-2 data-[selected=true]:bg-surface-2 data-[selected=true]:text-ink [&_svg]:size-4 [&_svg]:text-ink-3";

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-[#0d0820]/55 backdrop-blur-[2px]" />
        <D.Content className="fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-lift)]">
          <D.Title className="sr-only">Buscar na HastyDEV</D.Title>
          <D.Description className="sr-only">Busque desafios ou vá direto para uma página.</D.Description>
          <Command shouldFilter={false} loop>
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-5 text-ink-3" />
              <Command.Input
                value={search}
                onValueChange={setSearch}
                placeholder="Busque desafios, tecnologias ou páginas…"
                className="h-14 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink-3"
              />
              {results.isFetching && <LoaderCircle className="size-4 animate-spin text-ink-3" />}
              <Kbd>Esc</Kbd>
            </div>
            <Command.List className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
              {!results.isFetching && <Command.Empty className="px-3 py-8 text-center text-sm text-ink-3">Nenhum desafio encontrado para “{search}”.</Command.Empty>}

              {term.length >= 2 && results.data && results.data.items.length > 0 && (
                <Command.Group heading="Desafios" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-ink-3">
                  {results.data.items.map((p) => (
                    <Command.Item key={p.id} value={`p-${p.id}`} onSelect={() => go(`/desafios/${p.id}`)} className={item}>
                      <FileText />
                      <span className="min-w-0 flex-1 truncate">{p.title}</span>
                      <span className="shrink-0 text-xs font-semibold text-ink-3">{p.isPaid && p.reward ? formatBRL(p.reward) : "Voluntário"}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              {search.length < 2 && (
                <Command.Group heading="Ir para" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-ink-3">
                  {user && (
                    <Command.Item value="inicio" onSelect={() => go("/inicio")} className={item}>
                      <LayoutDashboard /> Início
                    </Command.Item>
                  )}
                  <Command.Item value="desafios" onSelect={() => go("/desafios")} className={item}>
                    <Compass /> Explorar desafios
                  </Command.Item>
                  <Command.Item value="ranking" onSelect={() => go("/ranking")} className={item}>
                    <Medal /> Ranking
                  </Command.Item>
                  {isOrg && (
                    <Command.Item value="novo" onSelect={() => go("/desafios/novo")} className={item}>
                      <PlusCircle /> Publicar desafio
                    </Command.Item>
                  )}
                  {user && !isOrg && (
                    <Command.Item value="solucoes" onSelect={() => go("/minhas-solucoes")} className={item}>
                      <Send /> Minhas soluções
                    </Command.Item>
                  )}
                  {user && (
                    <>
                      <Command.Item value="salvos" onSelect={() => go("/salvos")} className={item}>
                        <Bookmark /> Salvos
                      </Command.Item>
                      <Command.Item value="notificacoes" onSelect={() => go("/notificacoes")} className={item}>
                        <Bell /> Notificações
                      </Command.Item>
                      <Command.Item value="perfil" onSelect={() => go(`/u/${user.username}`)} className={item}>
                        <UserRound /> Meu perfil
                      </Command.Item>
                      <Command.Item value="config" onSelect={() => go("/configuracoes")} className={item}>
                        <Settings /> Configurações
                      </Command.Item>
                    </>
                  )}
                  <Command.Item
                    value="tema"
                    onSelect={() => {
                      toggle();
                      onOpenChange(false);
                    }}
                    className={item}
                  >
                    <Moon /> Alternar tema claro/escuro
                  </Command.Item>
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
