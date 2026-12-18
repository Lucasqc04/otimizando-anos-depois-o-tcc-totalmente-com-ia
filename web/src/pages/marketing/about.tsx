import { Link } from "react-router";
import { GitFork, Handshake, HeartPulse, Lightbulb, Medal, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/domain/contact-form";
import { GithubIcon } from "@/components/domain/brand-icons";
import lucas from "@/assets/team/lucas.webp";
import jeff from "@/assets/team/jeff.webp";
import portela from "@/assets/team/portela.webp";
import thiago from "@/assets/team/thiago.webp";
import { useTitle } from "@/lib/use-title";

const TEAM = [
  { name: "Lucas Quinteiro Campos", photo: lucas },
  { name: "Jefferson Laurindo da Silva", photo: jeff },
  { name: "Portela", photo: portela },
  { name: "Thiago", photo: thiago },
];

const VALUES = [
  { icon: Handshake, title: "Colaboração", text: "Unimos talentos para criar impacto positivo, ligando devs a organizações sociais e pequenos negócios." },
  { icon: Medal, title: "Gamificação", text: "Recompensas tornam o aprendizado envolvente e motivam cada dev a se desafiar." },
  { icon: Target, title: "Profissionalismo", text: "Escopo, prazo e retorno de verdade: experiência que conta no currículo." },
  { icon: HeartPulse, title: "Impacto social", text: "Tecnologia a serviço de quem transforma comunidades." },
  { icon: Lightbulb, title: "Inovação", text: "Várias soluções para o mesmo problema. A organização escolhe a melhor." },
  { icon: Sparkles, title: "Excelência", text: "Qualidade em cada entrega, do código à experiência de quem usa." },
];

const TIMELINE = [
  { date: "Outubro de 2023", title: "Nasce o TCC", text: "Quatro estudantes começam a HastyDEV com a hipótese de que desafios gamificados aproximam devs iniciantes de quem precisa de tecnologia." },
  { date: "Junho de 2024", title: "Primeira versão no ar", text: "Landing, cadastro com verificação por e-mail, feed de projetos, comentários, curtidas e sistema de níveis." },
  { date: "Dezembro de 2026", title: "Reimaginado com IA", text: "Plataforma unificada, envio de soluções com escolha de vencedor, conquistas, ranking, notificações e um visual novo." },
];

export default function About() {
  useTitle("Sobre");
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 lg:pt-20">
        <h1 className="display max-w-3xl text-[38px] sm:text-[52px]">Sucesso profissional ao alcance de todo mundo que quer começar.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-2">
          A HastyDEV é uma plataforma colaborativa e gamificada que conecta devs a MEIs e ONGs. Cada desafio resolvido enriquece a experiência de quem desenvolve e
          contribui para um mundo um pouco melhor.
        </p>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold">O que nos guia</h2>
          <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v) => (
              <div key={v.title} className="flex gap-4">
                <v.icon className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />
                <div>
                  <h3 className="font-semibold">{v.title}</h3>
                  <p className="mt-1 text-[15px] text-ink-3">{v.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="display text-[28px] sm:text-[36px]">Do TCC à versão 2.0</h2>
        <ol className="mt-10 space-y-0 border-l-2 border-dashed border-line-strong pl-8">
          {TIMELINE.map((t) => (
            <li key={t.date} className="relative pb-10 last:pb-0">
              <span className="absolute top-1 -left-[41px] size-4 rounded-full border-4 border-bg bg-primary" aria-hidden />
              <p className="text-sm font-semibold text-primary">{t.date}</p>
              <h3 className="mt-1 text-lg font-semibold">{t.title}</h3>
              <p className="mt-1 max-w-2xl text-[15.5px] text-ink-2">{t.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <a href="https://github.com/Hasty-DEV/HastyDEV" target="_blank" rel="noreferrer">
              <GithubIcon className="size-4" /> Código original
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="https://github.com/Lucasqc04/otimizando-anos-depois-o-tcc-totalmente-com-ia" target="_blank" rel="noreferrer">
              <GitFork /> Esta versão
            </a>
          </Button>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="display text-[28px] sm:text-[36px]">O time que criou a HastyDEV</h2>
          <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {TEAM.map((m) => (
              <li key={m.name}>
                <img src={m.photo} alt={`Foto de ${m.name}`} width={480} height={560} loading="lazy" className="aspect-[6/7] w-full rounded-2xl object-cover" />
                <p className="mt-3 font-semibold">{m.name}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contato" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="display text-[28px] sm:text-[36px]">Fale com a gente</h2>
          <p className="mt-4 text-[16.5px] text-ink-2">Quer publicar um desafio, propor parceria ou contar uma ideia? Mande uma mensagem.</p>
          <p className="mt-6 text-[15px] text-ink-3">
            Se for dúvida de uso, talvez já esteja na{" "}
            <Link to="/ajuda" className="font-semibold text-primary hover:underline">
              central de ajuda
            </Link>
            .
          </p>
        </div>
        <ContactForm />
      </section>
    </>
  );
}
