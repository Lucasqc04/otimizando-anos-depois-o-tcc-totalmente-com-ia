import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowLeft, Coins, GraduationCap, Trophy } from "lucide-react";
import { Logo, LogoMark } from "@/components/domain/logo";
import { ThemeToggle } from "@/components/domain/theme-toggle";
import { useStats } from "@/lib/queries";
import { formatCompact, formatNumber } from "@/lib/format";

const PERKS = [
  { icon: Trophy, title: "Desafios reais", text: "Problemas de pequenos negócios e ONGs, não exercícios inventados." },
  { icon: GraduationCap, title: "Portfólio que se monta sozinho", text: "Cada solução escolhida vira um case no seu perfil público." },
  { icon: Coins, title: "XP, níveis e prêmios", text: "Suba de Estagiário a Lenda e receba recompensas em dinheiro." },
];

/** Moldura das telas de conta: formulário à esquerda, contexto da plataforma à direita. */
export function AuthShell({ title, description, children, footer }: { title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const stats = useStats();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,600px)]">
      <a href="#conteudo" className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-primary-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Pular para o formulário
      </a>
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1">
            <Link to="/" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-3 hover:bg-surface-2 hover:text-ink sm:inline-flex">
              <ArrowLeft className="size-4" /> Voltar ao site
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main id="conteudo" className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">
          <h1 className="display text-[30px] sm:text-[36px]">{title}</h1>
          {description && <p className="mt-2.5 text-[15.5px] text-ink-3">{description}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-[15px] text-ink-3">{footer}</div>}
        </main>
      </div>

      <aside className="relative hidden overflow-hidden bg-[#1b1236] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 opacity-[0.08]">
          <LogoMark size={420} />
        </div>
        <p className="relative max-w-md display text-[34px] leading-[1.1] xl:text-[40px]">
          Código de verdade para quem precisa de verdade.
        </p>
        <ul className="relative space-y-6">
          {PERKS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-[#FFD21F]">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-0.5 text-[15px] text-white/65">{text}</p>
              </div>
            </li>
          ))}
        </ul>
        <dl className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
          {[
            ["desafios abertos", stats.data?.openProjects],
            ["devs na comunidade", stats.data?.devs],
            ["em prêmios pagos", stats.data ? `R$ ${formatCompact(stats.data.rewardsPaid)}` : undefined],
          ].map(([label, value]) => (
            <div key={label as string}>
              <dt className="text-[13px] text-white/55">{label}</dt>
              <dd className="numeral mt-1 text-2xl font-semibold">{value === undefined ? "–" : typeof value === "number" ? formatNumber(value) : value}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}

/** Aviso usado quando o servidor está sem e-mail configurado e devolve o código na resposta. */
export function DevCodeHint({ code, onFill }: { code: string; onFill: () => void }) {
  return (
    <div className="mb-5 flex items-center gap-3 rounded-xl border border-reward/40 bg-reward-soft px-4 py-3 text-[14px] text-ink-2">
      <p className="min-w-0 flex-1">
        Ambiente de demonstração, sem envio de e-mail. Seu código é <strong className="numeral tracking-widest text-ink">{code}</strong>.
      </p>
      <button type="button" onClick={onFill} className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-primary hover:bg-primary-soft">
        Preencher
      </button>
    </div>
  );
}

/** Só aceita caminhos internos no "voltar", para não virar redirecionamento aberto. */
export function safeRedirect(value: string | null, fallback = "/inicio") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
