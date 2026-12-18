import { Link } from "react-router";
import { Accordion } from "radix-ui";
import { BookOpen, ChevronDown, Code2, Store } from "lucide-react";
import { ContactForm } from "@/components/domain/contact-form";
import { FAQ } from "./landing";
import { useTitle } from "@/lib/use-title";

const GUIDES = [
  {
    icon: Code2,
    title: "Para devs",
    items: [
      ["Como escolho um desafio?", "Use os filtros por tecnologia, dificuldade e tipo de recompensa em Explorar desafios. Salve os que te interessam para acompanhar o prazo."],
      ["O que enviar como solução?", "O link do repositório (GitHub, GitLab…), uma demonstração publicada se possível e uma explicação do que você entregou e como rodar."],
      ["Como ganho XP?", "Acessando todos os dias, comentando, enviando soluções e vencendo desafios. Conquistas dão XP extra."],
    ],
  },
  {
    icon: Store,
    title: "Para MEIs e ONGs",
    items: [
      ["Como publico um bom desafio?", "Explique o problema, o que você espera receber e como vai avaliar. Quanto mais claro, melhores as soluções."],
      ["Quando escolho a vencedora?", "Você pode escolher a qualquer momento depois de receber soluções. Depois do prazo, o desafio fica em avaliação até você escolher."],
      ["Como pago o prêmio?", "Combine o pagamento diretamente com quem venceu. A HastyDEV não cobra taxa."],
    ],
  },
];

export default function Help() {
  useTitle("Ajuda");
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-10 sm:px-6 lg:pt-20">
        <h1 className="display text-[38px] sm:text-[52px]">Central de ajuda</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-2">Respostas rápidas sobre como participar. Não achou? O formulário no fim da página chega direto no time.</p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-2">
        {GUIDES.map((guide) => (
          <div key={guide.title} className="rounded-3xl border border-line bg-surface p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
                <guide.icon className="size-5" />
              </span>
              <h2 className="text-xl font-semibold">{guide.title}</h2>
            </div>
            <dl className="mt-6 space-y-5">
              {guide.items.map(([q, a]) => (
                <div key={q}>
                  <dt className="font-semibold">{q}</dt>
                  <dd className="mt-1 text-[15px] text-ink-2">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="flex items-center gap-3 text-2xl font-semibold">
            <BookOpen className="size-6 text-primary" /> Perguntas frequentes
          </h2>
          <Accordion.Root type="single" collapsible className="mt-6 divide-y divide-line border-y border-line">
            {FAQ.map(([q, a]) => (
              <Accordion.Item key={q} value={q}>
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold">
                    {q}
                    <ChevronDown className="size-5 shrink-0 text-ink-3 transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="pb-5 text-[15.5px] leading-relaxed text-ink-2">{a}</Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </div>
      </section>

      <section id="contato" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-semibold">Ainda precisa de ajuda?</h2>
        <p className="mt-2 mb-8 text-ink-2">
          Conte o que aconteceu. Se for sobre um desafio, inclua o link dele. Leia também a nossa{" "}
          <Link to="/privacidade" className="font-semibold text-primary hover:underline">
            política de privacidade
          </Link>
          .
        </p>
        <ContactForm />
      </section>
    </>
  );
}
