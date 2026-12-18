import { useTitle } from "@/lib/use-title";

const SECTIONS: [string, string[]][] = [
  ["Quais dados coletamos", [
    "Dados de cadastro: nome, sobrenome, nome de usuário, e-mail e, para organizações, o nome do negócio ou da ONG.",
    "Dados de perfil que você decide preencher: foto, bio, localização, habilidades e links de redes sociais.",
    "Conteúdo que você publica: desafios, soluções, comentários e arquivos anexados.",
    "Dados de uso: datas de acesso (para a sequência diária), XP, conquistas e notificações.",
  ]],
  ["Para que usamos", [
    "Criar e proteger sua conta, inclusive confirmando seu e-mail com um código.",
    "Mostrar seu perfil público, seu portfólio e sua posição no ranking.",
    "Avisar sobre comentários, soluções, vitórias e prazos.",
    "Melhorar a plataforma com estatísticas agregadas, sem identificar você.",
  ]],
  ["O que é público", [
    "Seu nome, nome de usuário, foto, bio, habilidades, links, nível, XP, conquistas e desafios vencidos.",
    "Seu e-mail nunca aparece para outras pessoas.",
    "Soluções enviadas só ficam visíveis para a organização que publicou o desafio, até serem escolhidas como vencedoras.",
  ]],
  ["Segurança", [
    "Senhas são guardadas com hash bcrypt e nunca em texto.",
    "A sessão usa cookie httpOnly, que scripts da página não conseguem ler.",
    "Códigos de verificação expiram em 15 minutos e têm limite de tentativas.",
    "Após 5 tentativas de login erradas, a conta fica bloqueada por 15 minutos.",
  ]],
  ["Seus direitos (LGPD)", [
    "Você pode acessar e corrigir seus dados a qualquer momento em Configurações.",
    "Você pode pedir a exclusão da conta ou uma cópia dos seus dados pelo formulário da central de ajuda.",
    "Respondemos pedidos em até 15 dias.",
  ]],
];

export default function Privacy() {
  useTitle("Política de privacidade");
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
      <h1 className="display text-[36px] sm:text-[48px]">Política de privacidade</h1>
      <p className="mt-4 text-ink-3">Atualizada em dezembro de 2026</p>
      <p className="mt-6 text-lg text-ink-2">Explicamos aqui, sem juridiquês, quais dados a HastyDEV usa, por quê e como você controla cada um deles.</p>
      <div className="mt-10 space-y-10">
        {SECTIONS.map(([title, items]) => (
          <section key={title}>
            <h2 className="text-xl font-semibold">{title}</h2>
            <div className="prose-hasty mt-3">
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
