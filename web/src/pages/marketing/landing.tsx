import { useState } from "react";
import { Link } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import { Accordion } from "radix-ui";
import {
  BadgeCheck,
  Building2,
  ChevronDown,
  Code2,
  Flame,
  HeartHandshake,
  MessageCircle,
  Send,
  Trophy,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/misc";
import { ProjectTicket, ProjectTicketSkeleton } from "@/components/domain/project-ticket";
import { BadgeIcon } from "@/components/domain/badge-icon";
import { LevelRing } from "@/components/domain/level";
import { useLeaderboard, useProjects, useStats } from "@/lib/queries";
import { formatBRL, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useTitle } from "@/lib/use-title";

export default function Landing() {
  useTitle(null);
  return (
    <>
      <Hero />
      <HowItWorks />
      <Audiences />
      <Gamification />
      <TopDevs />
      <Faq />
      <FinalCta />
    </>
  );
}

/* ───────────── Hero: o quadro de desafios é o produto de verdade, ao vivo ───────────── */

function Hero() {
  const stats = useStats();
  const projects = useProjects({ status: "open", sort: "recent", pageSize: 3 });
  const reduce = useReducedMotion();
  const tilts = [-2.2, 1.4, -0.6];

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-16 lg:pb-28">
        <div>
          <Link
            to="/desafios"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1.5 text-[13.5px] font-medium text-ink-2 transition-colors hover:border-line-strong"
          >
            <span className="relative flex size-5 items-center justify-center rounded-full bg-mint-soft">
              <span className="size-2 animate-pulse rounded-full bg-mint" />
            </span>
            {stats.data ? `${stats.data.openProjects} desafios recebendo soluções agora` : "Desafios recebendo soluções agora"}
          </Link>

          <h1 className="display mt-6 text-[40px] sm:text-[54px] lg:text-[60px]">Seu portfólio começa com um problema de verdade.</h1>

          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2 sm:text-lg">
            Pequenos negócios e ONGs publicam desafios com prazo e recompensa. Você envia sua solução, ganha XP e, se vencer, leva o prêmio e um projeto real para mostrar.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to="/desafios">
                Ver desafios abertos
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/cadastro?perfil=mei">Publicar um desafio</Link>
            </Button>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
            {[
              { label: "devs na plataforma", value: stats.data?.devs },
              { label: "negócios e ONGs", value: stats.data?.orgs },
              { label: "soluções enviadas", value: stats.data?.submissions },
            ].map((s) => (
              <div key={s.label}>
                <dt className="text-[13px] text-ink-3">{s.label}</dt>
                <dd className="numeral mt-1 text-2xl font-semibold">{s.value === undefined ? <Skeleton className="h-7 w-10" /> : formatNumber(s.value)}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Quadro de desafios */}
        <div className="relative lg:pl-6">
          <div className="absolute -inset-x-6 -inset-y-10 -z-10 rounded-[40px] bg-[radial-gradient(60%_60%_at_60%_40%,var(--primary-soft),transparent_70%)]" aria-hidden />
          <div className="space-y-4">
            {projects.isPending
              ? Array.from({ length: 3 }).map((_, i) => <ProjectTicketSkeleton key={i} />)
              : projects.data?.items.map((project, i) => (
                  <motion.div
                    key={project.id}
                    initial={reduce ? false : { opacity: 0, y: 40, rotate: 0 }}
                    animate={{ opacity: 1, y: 0, rotate: reduce ? 0 : tilts[i] }}
                    transition={{ delay: 0.15 + i * 0.12, type: "spring", stiffness: 140, damping: 18 }}
                    className={cn(i === 1 && "lg:ml-10", i === 2 && "hidden sm:block lg:ml-4")}
                  >
                    <ProjectTicket project={project} compact />
                  </motion.div>
                ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────── Como funciona: é uma sequência, então numeramos ───────────── */

function HowItWorks() {
  const steps = [
    {
      icon: Building2,
      title: "A organização publica o desafio",
      text: "Um MEI ou uma ONG descreve o problema, o prazo e a recompensa: dinheiro para negócios, impacto social para ONGs.",
    },
    {
      icon: Send,
      title: "Devs enviam suas soluções",
      text: "Você tira dúvidas nos comentários, desenvolve e envia o repositório com uma demonstração. Enviar já vale XP.",
    },
    {
      icon: Trophy,
      title: "A melhor solução vence",
      text: "A organização escolhe a vencedora e deixa um retorno. Quem vence leva o prêmio, muito XP e um projeto real no portfólio.",
    },
  ];
  return (
    <section id="como-funciona" className="scroll-mt-20 border-y border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <h2 className="display max-w-2xl text-[30px] sm:text-[40px]">Do problema ao portfólio em três passos</h2>
        <ol className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          <span className="absolute top-7 right-[16%] left-[16%] hidden border-t-2 border-dashed border-line-strong md:block" aria-hidden />
          {steps.map((step, i) => (
            <li key={step.title} className="relative">
              <div className="flex items-center gap-3">
                <span className="numeral relative grid size-14 place-items-center rounded-2xl bg-primary text-xl font-bold text-primary-ink shadow-[0_10px_24px_-10px_var(--primary)]">
                  {i + 1}
                </span>
                <step.icon className="size-6 text-ink-3" aria-hidden />
              </div>
              <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-3">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────── Para quem ───────────── */

type Audience = "dev" | "mei" | "ong";

const AUDIENCES: Record<Audience, { title: string; text: string; points: string[]; cta: string; to: string }> = {
  dev: {
    title: "Experiência real antes do primeiro emprego",
    text: "Chega de portfólio só com clones de tutorial. Resolva problemas de clientes de verdade e mostre o resultado.",
    points: [
      "Projetos com escopo, prazo e retorno de quem pediu",
      "XP, níveis e conquistas que aparecem no seu perfil público",
      "Prêmios em dinheiro nos desafios de pequenos negócios",
      "Ranking mensal para se destacar para recrutadores",
    ],
    cta: "Criar perfil de dev",
    to: "/cadastro?perfil=dev",
  },
  mei: {
    title: "Uma solução digital sem contratar uma agência",
    text: "Descreva o que o seu negócio precisa, defina quanto pode pagar e receba várias propostas funcionando.",
    points: [
      "Você só paga a solução que escolher como vencedora",
      "Várias soluções diferentes para o mesmo problema",
      "Converse com os devs nos comentários do desafio",
      "Arquivos de apoio, prazos e tudo organizado em um lugar",
    ],
    cta: "Publicar desafio do meu negócio",
    to: "/cadastro?perfil=mei",
  },
  ong: {
    title: "Tecnologia voluntária para a sua causa",
    text: "Desafios de ONGs são voluntários e ganham destaque. Devs ganham XP extra e a conquista Impacto social.",
    points: [
      "Soluções gratuitas feitas por devs motivados",
      "Destaque especial nos filtros e no ranking",
      "Retorno público que fortalece a reputação da ONG",
      "Código entregue em repositório, pronto para manter",
    ],
    cta: "Cadastrar minha ONG",
    to: "/cadastro?perfil=ong",
  },
};

function Audiences() {
  const [audience, setAudience] = useState<Audience>("dev");
  const a = AUDIENCES[audience];
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="display max-w-xl text-[30px] sm:text-[40px]">Uma plataforma, três jeitos de participar</h2>
        <Segmented
          label="Escolha seu perfil"
          value={audience}
          onChange={setAudience}
          options={[
            { value: "dev", label: "Sou dev" },
            { value: "mei", label: "Tenho um MEI" },
            { value: "ong", label: "Sou de uma ONG" },
          ]}
        />
      </div>

      <div key={audience} className="mt-10 grid animate-rise items-center gap-10 lg:grid-cols-2">
        <div>
          <h3 className="text-2xl font-semibold sm:text-[28px]">{a.title}</h3>
          <p className="mt-3 text-[16.5px] text-ink-2">{a.text}</p>
          <ul className="mt-6 space-y-3">
            {a.points.map((point) => (
              <li key={point} className="flex gap-3 text-[15.5px] text-ink-2">
                <BadgeCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-8">
            <Link to={a.to}>{a.cta}</Link>
          </Button>
        </div>
        <AudiencePreview audience={audience} />
      </div>
    </section>
  );
}

function AudiencePreview({ audience }: { audience: Audience }) {
  if (audience === "dev") {
    return (
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-4">
          <LevelRing level={6} current={260} needed={350} size={72} />
          <div>
            <p className="text-lg font-semibold">Marina Alves</p>
            <p className="text-sm text-ink-3">Nível Pleno, 640 XP e 4 dias seguidos</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1 rounded-lg bg-ember-soft px-2 py-1 text-sm font-bold text-ember">
            <Flame className="size-4" /> 4
          </span>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-3">
          {["footprints", "rocket", "trophy", "heart-handshake"].map((icon, i) => (
            <div key={icon} className="flex flex-col items-center gap-2 rounded-2xl bg-surface-2 p-3">
              <BadgeIcon icon={icon} earned={i < 3} size={44} />
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2.5">
          {[
            ["Venceu “Landing page de inauguração”", "+100"],
            ["Enviou solução para “Cardápio digital”", "+25"],
            ["Acesso diário (4 dias seguidos)", "+11"],
          ].map(([label, xp]) => (
            <div key={label} className="flex items-center justify-between gap-4 rounded-xl border border-line px-3.5 py-2.5 text-sm">
              <span className="truncate text-ink-2">{label}</span>
              <span className="numeral shrink-0 font-semibold text-reward-deep">{xp} XP</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  const paid = audience === "mei";
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-3">
          <Avatar name={paid ? "Padaria Pão da Vila" : "ONG Patinhas do Bem"} size={44} square />
          <div>
            <p className="font-semibold">{paid ? "Padaria Pão da Vila" : "ONG Patinhas do Bem"}</p>
            <p className="text-sm text-ink-3">{paid ? "Cardápio digital com pedidos pelo WhatsApp" : "Site de adoção com fila de interessados"}</p>
          </div>
        </div>
        <div className={cn("mt-5 flex items-center justify-between rounded-2xl px-5 py-4", paid ? "bg-reward-soft" : "bg-mint-soft")}>
          <div>
            <p className={cn("text-sm font-medium", paid ? "text-reward-deep" : "text-mint")}>{paid ? "Prêmio para a vencedora" : "Desafio voluntário"}</p>
            <p className={cn("numeral mt-1 text-3xl font-bold", paid ? "text-[#1a1433] dark:text-reward" : "text-mint")}>{paid ? formatBRL(800) : "Impacto social"}</p>
          </div>
          {paid ? <Zap className="size-9 fill-reward text-reward-deep" /> : <HeartHandshake className="size-9 text-mint" />}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          {[
            { icon: Send, value: paid ? "4" : "6", label: "soluções" },
            { icon: MessageCircle, value: paid ? "7" : "9", label: "comentários" },
            { icon: Code2, value: paid ? "12d" : "20d", label: "de prazo" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-surface-2 py-3">
              <s.icon className="mx-auto size-4 text-ink-3" />
              <p className="numeral mt-1 text-lg font-semibold">{s.value}</p>
              <p className="text-xs text-ink-3">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────── Gamificação: regras reais, não promessas ───────────── */

const XP_ACTIONS = [
  ["Acessar a plataforma no dia", "+5 XP", "+2 por dia seguido"],
  ["Comentar em um desafio", "+2 XP", "até 5 por dia"],
  ["Publicar um desafio", "+20 XP", "para MEIs e ONGs"],
  ["Enviar uma solução", "+25 XP", "uma vez por desafio"],
  ["Vencer um desafio", "+100 a 350 XP", "conforme a dificuldade"],
];

const LADDER = [
  { level: 1, title: "Estagiário", xp: 0 },
  { level: 3, title: "Júnior", xp: 150 },
  { level: 5, title: "Pleno", xp: 500 },
  { level: 7, title: "Sênior", xp: 1050 },
  { level: 9, title: "Especialista", xp: 1800 },
  { level: 11, title: "Lenda", xp: 2750 },
];

function Gamification() {
  return (
    <section className="border-y border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-24">
        <div>
          <h2 className="display text-[30px] sm:text-[40px]">Cada passo conta no seu perfil</h2>
          <p className="mt-4 max-w-md text-[16.5px] text-ink-2">
            XP mostra o quanto você pratica. Conquistas mostram o que você já fez. Tudo fica no seu perfil público, pronto para mandar junto do currículo.
          </p>
          <div className="mt-10">
            <p className="text-sm font-semibold text-ink-2">Trilha de níveis</p>
            <ol className="mt-4 flex items-end gap-1.5">
              {LADDER.map((step, i) => (
                <li key={step.level} className="flex-1">
                  <div
                    className={cn("rounded-t-lg", i === LADDER.length - 1 ? "bg-reward" : "bg-primary")}
                    style={{ height: 26 + i * 18, opacity: 0.35 + i * 0.13 }}
                    aria-hidden
                  />
                  <p className="mt-2 truncate text-[13px] font-semibold">{step.title}</p>
                  <p className="numeral text-[11.5px] text-ink-3">{formatNumber(step.xp)} XP</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-bg p-2">
          <table className="w-full text-left">
            <caption className="sr-only">Quanto XP cada ação rende</caption>
            <thead>
              <tr className="text-[13px] text-ink-3">
                <th className="px-4 py-3 font-medium">Ação</th>
                <th className="px-4 py-3 text-right font-medium">Recompensa</th>
              </tr>
            </thead>
            <tbody>
              {XP_ACTIONS.map(([action, xp, note]) => (
                <tr key={action} className="border-t border-line">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-ink">{action}</p>
                    <p className="text-[13px] text-ink-3">{note}</p>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="numeral inline-flex items-center gap-1 rounded-lg bg-reward-soft px-2.5 py-1 text-[14px] font-semibold whitespace-nowrap text-reward-deep">{xp}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 pt-2 pb-4 text-[13.5px] text-ink-3">Mais 11 conquistas com XP bônus, como Primeira vitória, Hat-trick e Impacto social.</p>
        </div>
      </div>
    </section>
  );
}

/* ───────────── Destaques do mês ───────────── */

function TopDevs() {
  const board = useLeaderboard("month");
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="display text-[30px] sm:text-[40px]">Quem mais evoluiu este mês</h2>
          <p className="mt-3 text-[16.5px] text-ink-2">O ranking mensal recomeça todo dia 1º. Sempre dá tempo de chegar ao topo.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/ranking">Ver ranking completo</Link>
        </Button>
      </div>
      <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {board.isPending
          ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)
          : board.data?.items.slice(0, 5).map((entry) => (
              <li key={entry.user.id}>
                <Link
                  to={`/u/${entry.user.username}`}
                  className={cn(
                    "flex h-full flex-col rounded-2xl border bg-surface p-4 transition-colors hover:border-line-strong",
                    entry.position === 1 ? "border-reward/70" : "border-line",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={cn("numeral text-2xl font-bold", entry.position === 1 ? "text-reward-deep" : "text-ink-3")}>{entry.position}º</span>
                    {entry.position === 1 && <Trophy className="size-5 text-reward-deep" aria-label="Primeiro lugar" />}
                  </div>
                  <Avatar name={entry.user.name} src={entry.user.avatarUrl} size={44} className="mt-3" />
                  <p className="mt-3 truncate font-semibold">{entry.user.name}</p>
                  <p className="text-[13px] text-ink-3">
                    Nível {entry.user.level}, <span className="numeral font-semibold text-ink-2">{formatNumber(entry.score)}</span> XP no mês
                  </p>
                </Link>
              </li>
            ))}
      </ol>
    </section>
  );
}

/* ───────────── Perguntas frequentes ───────────── */

export const FAQ = [
  ["Quanto custa usar a HastyDEV?", "Nada. Criar conta, enviar soluções e publicar desafios é gratuito. Em desafios pagos, a organização paga o prêmio direto para quem venceu."],
  ["Preciso ter experiência para participar?", "Não. Os desafios têm níveis de dificuldade e os de nível Iniciante foram pensados para quem está começando. Participar já rende XP, mesmo sem vencer."],
  ["Como a solução vencedora é escolhida?", "A organização que publicou o desafio avalia as soluções depois do prazo e escolhe a vencedora, deixando um retorno. Quem não venceu é avisado e mantém o XP do envio."],
  ["Quem fica com o código?", "O código fica no seu repositório. A organização vencedora recebe o direito de usar a solução escolhida. Combine detalhes de licença nos comentários do desafio."],
  ["Posso editar minha solução depois de enviar?", "Sim. Enquanto o desafio estiver recebendo soluções, você pode atualizar links e descrição ou retirar a sua participação."],
  ["Como funciona para ONGs?", "Desafios de ONGs são voluntários. Em troca, ganham destaque na plataforma e quem vence ganha a conquista Impacto social, que aparece no perfil."],
];

function Faq() {
  return (
    <section className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-24">
        <div>
          <h2 className="display text-[30px] sm:text-[40px]">Perguntas frequentes</h2>
          <p className="mt-4 text-[16.5px] text-ink-2">
            Ainda com dúvida?{" "}
            <Link to="/ajuda#contato" className="font-semibold text-primary underline-offset-4 hover:underline">
              Fale com a gente
            </Link>
            .
          </p>
        </div>
        <Accordion.Root type="single" collapsible className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <Accordion.Item key={q} value={q}>
              <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold">
                  {q}
                  <ChevronDown className="size-5 shrink-0 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="overflow-hidden pb-5 text-[15.5px] leading-relaxed text-ink-2">{a}</Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="relative overflow-hidden rounded-[32px] bg-primary px-6 py-14 text-primary-ink sm:px-14">
        <svg className="absolute -top-10 -right-10 h-[140%] opacity-90" viewBox="0 0 64 64" aria-hidden>
          <path d="M36.5 9 17 36h12.5L26 55l21-29H34.5L36.5 9Z" fill="#FFD21F" />
        </svg>
        <div className="relative max-w-xl">
          <h2 className="display text-[30px] text-primary-ink sm:text-[42px]">Seu primeiro desafio leva menos de um minuto para começar.</h2>
          <p className="mt-4 text-[16.5px] opacity-85">Crie a conta, escolha um desafio e envie quando estiver pronto.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" variant="reward">
              <Link to="/cadastro">Criar conta grátis</Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="text-primary-ink hover:bg-white/10 hover:text-primary-ink">
              <Link to="/desafios">Explorar sem cadastro</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
