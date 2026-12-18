import { useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import {
  Bell,
  Bookmark,
  Compass,
  Flame,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Medal,
  Plus,
  Search,
  Send,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/domain/logo";
import { ThemeToggle } from "@/components/domain/theme-toggle";
import { NotificationsBell } from "@/components/domain/notifications-bell";
import { CommandPalette } from "@/components/domain/command-palette";
import { LevelRing } from "@/components/domain/level";
import { RoleTag } from "@/components/domain/user-chip";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Kbd, Skeleton } from "@/components/ui/misc";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { useAuth } from "@/lib/auth";
import { useUnreadCount } from "@/lib/queries";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  auth?: boolean;
  role?: "dev" | "org";
  badge?: number;
}

function useNavItems(): NavItem[] {
  const { user, isOrg } = useAuth();
  const unread = useUnreadCount(Boolean(user));
  const items: NavItem[] = [
    { to: "/inicio", label: "Início", icon: LayoutDashboard, auth: true },
    { to: "/desafios", label: "Explorar desafios", icon: Compass },
    { to: "/ranking", label: "Ranking", icon: Medal },
    { to: "/minhas-solucoes", label: "Minhas soluções", icon: Send, auth: true, role: "dev" },
    { to: "/meus-desafios", label: "Meus desafios", icon: FolderKanban, auth: true, role: "org" },
    { to: "/salvos", label: "Salvos", icon: Bookmark, auth: true },
    { to: "/notificacoes", label: "Notificações", icon: Bell, auth: true, badge: unread.data?.unreadCount },
  ];
  return items.filter((item) => (!item.auth || user) && (!item.role || (item.role === "org" ? isOrg : user && !isOrg)));
}

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === "/desafios"}
      className={({ isActive }) =>
        cn(
          "group flex h-10 items-center gap-3 rounded-[10px] px-3 text-[15px] font-medium text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink",
          isActive && "bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary",
        )
      }
    >
      <Icon className="size-[18px] shrink-0" aria-hidden />
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge ? <span className="numeral grid h-5 min-w-5 place-items-center rounded-full bg-ember px-1.5 text-[11px] font-bold text-white">{item.badge > 99 ? "99+" : item.badge}</span> : null}
    </NavLink>
  );
}

function LevelCard() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Link to={`/u/${user.username}`} className="block rounded-2xl border border-line bg-surface p-3.5 transition-colors hover:border-line-strong">
      <div className="flex items-center gap-3">
        <LevelRing level={user.level} current={user.progress.current} needed={user.progress.needed} size={50} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{user.levelTitle}</p>
          <p className="text-[13px] text-ink-3">
            <span className="numeral font-semibold text-ink-2">{formatNumber(user.xp)}</span> XP
          </p>
        </div>
        {user.streak > 0 && (
          <span className="inline-flex items-center gap-0.5 rounded-lg bg-ember-soft px-1.5 py-1 text-[13px] font-bold text-ember" title={`${user.streak} dias seguidos`}>
            <Flame className="size-4" aria-hidden />
            <span className="numeral">{user.streak}</span>
            <span className="sr-only">dias seguidos</span>
          </span>
        )}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div className="h-full rounded-full bg-reward" style={{ width: `${Math.min((user.progress.current / user.progress.needed) * 100, 100)}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-ink-3">{formatNumber(user.progress.needed - user.progress.current)} XP para o nível {user.level + 1}</p>
    </Link>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <Menu>
      <MenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-full p-0.5 transition-shadow hover:ring-4 hover:ring-surface-3" aria-label="Abrir menu da conta">
          <Avatar name={user.name} src={user.avatarUrl} size={36} square={user.role !== "dev"} />
        </button>
      </MenuTrigger>
      <MenuContent className="w-64">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <Avatar name={user.name} src={user.avatarUrl} size={40} square={user.role !== "dev"} />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate font-semibold">
              <span className="truncate">{user.name}</span> <RoleTag role={user.role} />
            </p>
            <p className="truncate text-[13px] text-ink-3">{user.email}</p>
          </div>
        </div>
        <MenuSeparator />
        <MenuItem onSelect={() => navigate(`/u/${user.username}`)}>
          <UserRound /> Meu perfil
        </MenuItem>
        <MenuItem onSelect={() => navigate("/configuracoes")}>
          <Settings /> Configurações
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          danger
          onSelect={async () => {
            await logout();
            navigate("/");
          }}
        >
          <LogOut /> Sair
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function MobileNav() {
  const { user, isOrg } = useAuth();
  const items: { to: string; label: string; icon: LucideIcon; primary?: boolean }[] = user
    ? [
        { to: "/inicio", label: "Início", icon: LayoutDashboard },
        { to: "/desafios", label: "Explorar", icon: Compass },
        isOrg ? { to: "/desafios/novo", label: "Publicar", icon: Plus, primary: true } : { to: "/ranking", label: "Ranking", icon: Medal },
        isOrg ? { to: "/meus-desafios", label: "Desafios", icon: FolderKanban } : { to: "/minhas-solucoes", label: "Soluções", icon: Send },
        { to: `/u/${user.username}`, label: "Perfil", icon: UserRound },
      ]
    : [
        { to: "/desafios", label: "Explorar", icon: Compass },
        { to: "/ranking", label: "Ranking", icon: Medal },
        { to: "/entrar", label: "Entrar", icon: UserRound },
      ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden" aria-label="Navegação principal">
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-2">
        {items.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              end={item.to === "/desafios"}
              className={({ isActive }) => cn("flex h-16 flex-col items-center justify-center gap-1 text-[11.5px] font-semibold text-ink-3", isActive && !item.primary && "text-primary")}
            >
              {item.primary ? (
                <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-ink shadow-[0_8px_18px_-8px_var(--primary)]">
                  <item.icon className="size-5" aria-hidden />
                </span>
              ) : (
                <item.icon className="size-[22px]" aria-hidden />
              )}
              <span className={cn(item.primary && "sr-only")}>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function AppLayout() {
  const { user, isOrg, status } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const items = useNavItems();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#conteudo" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Pular para o conteúdo
      </a>

      {/* Barra lateral (desktop) */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 border-r border-line bg-bg px-4 py-5 lg:flex">
        <Logo to={user ? "/inicio" : "/"} className="px-2" />
        <button
          onClick={() => setPaletteOpen(true)}
          className="flex h-10 items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3 text-[14.5px] text-ink-3 transition-colors hover:border-line-strong"
        >
          <Search className="size-4" aria-hidden />
          <span className="flex-1 text-left">Buscar…</span>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </button>
        <nav className="flex flex-col gap-0.5" aria-label="Principal">
          {items.map((item) => (
            <SidebarLink key={item.to} item={item} />
          ))}
        </nav>
        {isOrg && (
          <Button asChild size="lg" className="w-full">
            <Link to="/desafios/novo">
              <Plus /> Publicar desafio
            </Link>
          </Button>
        )}
        <div className="mt-auto space-y-3">
          {status === "loading" ? (
            <Skeleton className="h-28 w-full rounded-2xl" />
          ) : user ? (
            <LevelCard />
          ) : (
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="font-semibold">Participe dos desafios</p>
              <p className="mt-1 text-sm text-ink-3">Crie sua conta para enviar soluções, ganhar XP e montar seu portfólio.</p>
              <div className="mt-3 grid gap-2">
                <Button asChild>
                  <Link to="/cadastro">Criar conta grátis</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link to="/entrar">Já tenho conta</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Topo */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-bg/85 px-4 backdrop-blur-lg sm:px-6">
          <Logo to={user ? "/inicio" : "/"} compact className="lg:hidden" />
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => setPaletteOpen(true)} aria-label="Buscar" className="lg:hidden">
              <Search />
            </Button>
            <ThemeToggle />
            {user && <NotificationsBell />}
            {user ? (
              <div className="ml-1">
                <UserMenu />
              </div>
            ) : (
              status !== "loading" && (
                <div className="ml-1 hidden gap-2 sm:flex">
                  <Button asChild variant="ghost">
                    <Link to="/entrar">Entrar</Link>
                  </Button>
                  <Button asChild>
                    <Link to="/cadastro">Criar conta</Link>
                  </Button>
                </div>
              )
            )}
          </div>
        </header>

        <main id="conteudo" className="flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-16">
          <Outlet />
        </main>
      </div>

      <MobileNav />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}

/** Protege rotas que precisam de login e, opcionalmente, de um perfil específico. */
export function RequireAuth({ children, role }: { children: ReactNode; role?: "dev" | "org" }) {
  const { user, status, isOrg } = useAuth();
  const location = useLocation();
  if (status === "loading") {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }
  if (!user) return <Navigate to={`/entrar?voltar=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (role === "org" && !isOrg) return <Navigate to="/inicio" replace />;
  if (role === "dev" && isOrg) return <Navigate to="/inicio" replace />;
  return <>{children}</>;
}

export function PageHeader({ title, description, action, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="display text-[28px] sm:text-[34px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15.5px] text-ink-3">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 gap-2">{action}</div>}
    </div>
  );
}
