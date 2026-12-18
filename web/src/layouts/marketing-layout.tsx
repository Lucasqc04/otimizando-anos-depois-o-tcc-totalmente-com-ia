import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { GitFork, Menu, X } from "lucide-react";
import { Logo } from "@/components/domain/logo";
import { ThemeToggle } from "@/components/domain/theme-toggle";
import { GithubIcon } from "@/components/domain/brand-icons";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/desafios", label: "Desafios" },
  { to: "/ranking", label: "Ranking" },
  { to: "/sobre", label: "Sobre" },
  { to: "/ajuda", label: "Ajuda" },
];

export function MarketingHeader() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn("sticky top-0 z-40 transition-[background,border,backdrop-filter]", scrolled || open ? "border-b border-line bg-bg/85 backdrop-blur-lg" : "border-b border-transparent")}>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => cn("rounded-lg px-3 py-2 text-[15px] font-medium text-ink-2 transition-colors hover:text-ink", isActive && "text-ink")}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />
          {user ? (
            <Button asChild className="hidden sm:inline-flex">
              <Link to="/inicio">Ir para o painel</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link to="/entrar">Entrar</Link>
              </Button>
              <Button asChild className="hidden sm:inline-flex">
                <Link to="/cadastro">Criar conta grátis</Link>
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? "Fechar menu" : "Abrir menu"}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-line px-4 pt-2 pb-5 md:hidden" aria-label="Principal">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className="block rounded-lg px-3 py-3 text-[16px] font-medium text-ink-2 hover:bg-surface-2">
              {item.label}
            </NavLink>
          ))}
          <div className="mt-3 grid grid-cols-2 gap-2">
            {user ? (
              <Button asChild className="col-span-2">
                <Link to="/inicio">Ir para o painel</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline">
                  <Link to="/entrar">Entrar</Link>
                </Button>
                <Button asChild>
                  <Link to="/cadastro">Criar conta</Link>
                </Button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-[15px] text-ink-3">Projeto nascido como TCC e reimaginado anos depois. Desafios reais de MEIs e ONGs para quem quer começar na área.</p>
          <div className="mt-5 flex gap-1">
            {[
              { href: "https://github.com/Hasty-DEV/HastyDEV", label: "Código original da HastyDEV no GitHub", Icon: GithubIcon },
              { href: "https://github.com/Lucasqc04/otimizando-anos-depois-o-tcc-totalmente-com-ia", label: "Esta versão no GitHub", Icon: GitFork },
            ].map(({ href, label, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid size-10 place-items-center rounded-xl text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink">
                <Icon className="size-[18px]" />
              </a>
            ))}
          </div>
        </div>
        {[
          { title: "Plataforma", links: [["Explorar desafios", "/desafios"], ["Ranking", "/ranking"], ["Criar conta", "/cadastro"]] },
          { title: "Para organizações", links: [["Publicar um desafio", "/cadastro?perfil=mei"], ["ONGs", "/cadastro?perfil=ong"], ["Como funciona", "/#como-funciona"]] },
          { title: "HastyDEV", links: [["Sobre e time", "/sobre"], ["Ajuda", "/ajuda"], ["Privacidade", "/privacidade"]] },
        ].map((col) => (
          <div key={col.title}>
            <h2 className="text-sm font-semibold text-ink">{col.title}</h2>
            <ul className="mt-3 space-y-2">
              {col.links.map(([label, to]) => (
                <li key={to}>
                  <Link to={to} className="text-[15px] text-ink-3 transition-colors hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-5 text-sm text-ink-3 sm:px-6">© {new Date().getFullYear()} HastyDEV. Feito por Jefferson, Lucas, Portela e Thiago.</p>
      </div>
    </footer>
  );
}

export function MarketingLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#conteudo" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Pular para o conteúdo
      </a>
      <MarketingHeader />
      <main id="conteudo" className="flex-1">
        <Outlet />
      </main>
      <MarketingFooter />
    </div>
  );
}
