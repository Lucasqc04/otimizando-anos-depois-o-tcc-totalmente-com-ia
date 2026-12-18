/**
 * Dados de demonstração para rodar a HastyDEV localmente.
 * Contas de teste (senha: hasty123):
 *   dev@hastydev.com  → dev
 *   mei@hastydev.com  → MEI (Padaria Pão da Vila)
 *   ong@hastydev.com  → ONG (ONG Patinhas do Bem)
 */
import bcrypt from "bcryptjs";
import { pathToFileURL } from "node:url";
import { sequelize } from "./db/sequelize.js";
import {
  Bookmark,
  Comment,
  Like,
  Notification,
  Project,
  Submission,
  User,
  UserBadge,
  XpEvent,
  syncDatabase,
  type Difficulty,
  type Role,
} from "./db/models.js";
import { levelFromXp } from "./lib/gamification.js";

export const DEMO_PASSWORD = "hasty123";
const DAY = 86_400_000;
const daysFromNow = (days: number, hour = 18) => {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date;
};

interface SeedUser {
  key: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  orgName?: string;
  headline?: string;
  bio?: string;
  location?: string;
  skills?: string[];
  github?: string;
  linkedin?: string;
  instagram?: string;
  website?: string;
  xp?: number;
  streak?: number;
}

const USERS: SeedUser[] = [
  { key: "marina", username: "marina.dev", email: "dev@hastydev.com", firstName: "Marina", lastName: "Alves", role: "dev", headline: "Front-end em formação, apaixonada por acessibilidade", bio: "Estudante de ADS no último semestre. Gosto de transformar problemas de pequenos negócios em interfaces simples. Procurando meu primeiro estágio e montando portfólio com projetos reais.", location: "Campinas, SP", skills: ["React", "TypeScript", "Tailwind", "Figma", "Node.js"], github: "https://github.com/marina-dev", linkedin: "https://linkedin.com/in/marina-dev", xp: 640, streak: 4 },
  { key: "gabi", username: "gabi.data", email: "gabi@hastydev.com", firstName: "Gabriela", lastName: "Costa", role: "dev", headline: "Back-end Python e automações", bio: "Desenvolvo APIs e automações. Já ajudei três ONGs a organizarem seus dados.", location: "Belo Horizonte, MG", skills: ["Python", "FastAPI", "PostgreSQL", "Docker"], github: "https://github.com/gabi-data", xp: 2180, streak: 12 },
  { key: "rafa", username: "rafa.codes", email: "rafa@hastydev.com", firstName: "Rafael", lastName: "Torres", role: "dev", headline: "Full-stack JavaScript", bio: "Full-stack com foco em produtos para pequenos negócios.", location: "Recife, PE", skills: ["React", "Node.js", "Express", "MySQL", "Figma", "HTML", "CSS"], github: "https://github.com/rafa-codes", xp: 1490, streak: 6 },
  { key: "bia", username: "bia.front", email: "bia@hastydev.com", firstName: "Beatriz", lastName: "Nunes", role: "dev", headline: "Mobile e front-end", skills: ["Flutter", "React Native", "React", "TypeScript"], location: "Curitiba, PR", xp: 990, streak: 2 },
  { key: "joao", username: "joao.backend", email: "joao@hastydev.com", firstName: "João Pedro", lastName: "Silva", role: "dev", headline: "Back-end Node.js", skills: ["Node.js", "Express", "PostgreSQL", "Prisma"], location: "São Paulo, SP", xp: 420, streak: 1 },
  { key: "camila", username: "camila.ux", email: "camila@hastydev.com", firstName: "Camila", lastName: "Rocha", role: "dev", headline: "UX/UI designer que programa", skills: ["Figma", "HTML", "CSS", "JavaScript"], location: "Salvador, BA", xp: 270 },
  { key: "leo", username: "leo.mobile", email: "leo@hastydev.com", firstName: "Leonardo", lastName: "Prado", role: "dev", headline: "Começando em mobile", skills: ["Flutter", "Dart"], location: "Goiânia, GO", xp: 160 },
  { key: "victor", username: "victor.dev", email: "victor@hastydev.com", firstName: "Victor", lastName: "Hugo", role: "dev", skills: ["JavaScript", "HTML", "CSS"], xp: 60 },
  { key: "padaria", username: "padaria.vila", email: "mei@hastydev.com", firstName: "Carlos", lastName: "Mendes", role: "mei", orgName: "Padaria Pão da Vila", headline: "Pães artesanais desde 2009", bio: "Padaria de bairro com fornada três vezes ao dia. Queremos vender mais pelo WhatsApp sem perder o jeito de bairro.", location: "Campinas, SP", instagram: "https://instagram.com/paodavila", xp: 180 },
  { key: "patinhas", username: "patinhas", email: "ong@hastydev.com", firstName: "Renata", lastName: "Lima", role: "ong", orgName: "ONG Patinhas do Bem", headline: "Resgate e adoção responsável", bio: "Cuidamos de mais de 120 cães e gatos resgatados. Toda ajuda de tecnologia vira mais adoções.", location: "Sorocaba, SP", website: "https://patinhasdobem.org.br", xp: 230 },
  { key: "costura", username: "costura.viva", email: "costura@hastydev.com", firstName: "Juliana", lastName: "Freitas", role: "mei", orgName: "Ateliê Costura Viva", headline: "Moda sob medida", location: "Juiz de Fora, MG", xp: 90 },
  { key: "navalha", username: "navalha.ouro", email: "navalha@hastydev.com", firstName: "Diego", lastName: "Ramos", role: "mei", orgName: "Barbearia Navalha de Ouro", headline: "Barbearia clássica", location: "Santos, SP", xp: 120 },
  { key: "ler", username: "ler.viver", email: "ler@hastydev.com", firstName: "Sônia", lastName: "Batista", role: "ong", orgName: "Instituto Ler é Viver", headline: "Bibliotecas comunitárias na periferia", location: "Fortaleza, CE", xp: 210 },
  { key: "horta", username: "horta.raiz", email: "horta@hastydev.com", firstName: "Paulo", lastName: "Andrade", role: "ong", orgName: "Horta Comunitária Raiz", headline: "Agricultura urbana e alimentação", location: "Porto Alegre, RS", xp: 150 },
];

interface SeedProject {
  key: string;
  owner: string;
  title: string;
  summary: string;
  description: string;
  companyInfo: string;
  categories: string[];
  technologies: string[];
  isPaid: boolean;
  reward?: number;
  difficulty: Difficulty;
  deadlineDays: number;
  createdDaysAgo: number;
  winner?: string;
}

const PROJECTS: SeedProject[] = [
  {
    key: "cardapio", owner: "padaria", title: "Cardápio digital com pedidos pelo WhatsApp",
    summary: "Um cardápio online que monta o pedido e envia pronto para o WhatsApp da padaria, com horários de fornada.",
    description: `Hoje recebemos pedidos por mensagem solta e muita coisa se perde. Queremos um cardápio simples que o cliente abre pelo celular, escolhe os itens e envia o pedido já organizado para o nosso WhatsApp.

## O que esperamos
- Lista de produtos com foto, preço e categoria (pães, doces, salgados, bebidas)
- Carrinho com observações por item ("bem assado", "sem açúcar")
- Botão que abre o WhatsApp com o pedido formatado
- Aviso de horários de fornada e de produtos esgotados
- Painel simples para eu mudar preços e marcar o que acabou

## Critérios de avaliação
- Funcionar bem em celulares básicos
- Ser fácil de atualizar sem programador
- Código organizado e com instruções de uso`,
    companyInfo: "Padaria de bairro com 3 funcionários. Atendemos cerca de 200 clientes por dia.",
    categories: ["Web", "E-commerce"], technologies: ["React", "TypeScript", "Tailwind"],
    isPaid: true, reward: 800, difficulty: "intermediario", deadlineDays: 12, createdDaysAgo: 4,
  },
  {
    key: "adocao", owner: "patinhas", title: "Site de adoção com fila de interessados",
    summary: "Vitrine dos animais disponíveis com formulário de interesse e fila organizada para a equipe de voluntários.",
    description: `Divulgamos os animais só pelo Instagram e as mensagens viram uma bagunça. Precisamos de um site onde cada animal tenha sua página e as pessoas interessadas entrem numa fila.

## O que esperamos
- Página para cada animal com fotos, idade, porte, temperamento e vacinas
- Filtros por espécie, porte e idade
- Formulário de interesse com perguntas sobre a casa e a rotina
- Painel para voluntários aprovarem, recusarem ou agendarem visita
- Página de doações com chave Pix

## Critérios de avaliação
- Acessível e leve
- Fácil para voluntários sem experiência técnica`,
    companyInfo: "ONG com 40 voluntários e mais de 120 animais sob cuidado em Sorocaba.",
    categories: ["Web", "Impacto social"], technologies: ["Next.js", "Node.js", "PostgreSQL"],
    isPaid: false, difficulty: "intermediario", deadlineDays: 20, createdDaysAgo: 6,
  },
  {
    key: "catalogo", owner: "costura", title: "Catálogo de peças sob medida com agendamento de prova",
    summary: "Catálogo de modelos com tabela de medidas e agenda para a cliente marcar a prova no ateliê.",
    description: `Fazemos roupas sob medida e queremos mostrar os modelos e deixar a cliente marcar a prova sozinha.

## O que esperamos
- Catálogo de modelos com variações de tecido
- Guia para a cliente tirar as próprias medidas
- Agenda de provas com horários livres
- Confirmação por e-mail
- Área da cliente com histórico de pedidos

## Critérios de avaliação
- Visual elegante e rápido
- Agenda sem conflitos de horário`,
    companyInfo: "Ateliê com 2 costureiras, atendendo noivas e formandas.",
    categories: ["Web", "Agendamento"], technologies: ["React", "Node.js", "Express", "MySQL"],
    isPaid: true, reward: 1200, difficulty: "avancado", deadlineDays: 25, createdDaysAgo: 2,
  },
  {
    key: "agenda", owner: "navalha", title: "Agenda online para barbearia com lembretes",
    summary: "Clientes escolhem barbeiro, serviço e horário. Lembrete automático um dia antes.",
    description: `Perdemos muitos horários porque o cliente esquece. Queremos uma agenda online com lembrete.

## O que esperamos
- Escolha de barbeiro, serviço e horário
- Bloqueio de horários de almoço e folgas
- Lembrete por e-mail ou WhatsApp um dia antes
- Relatório de faltas por cliente

## Critérios de avaliação
- Agendamento em menos de 1 minuto
- Painel claro para a recepção`,
    companyInfo: "Barbearia com 4 cadeiras em Santos.",
    categories: ["Mobile", "Agendamento"], technologies: ["React Native", "Node.js", "PostgreSQL"],
    isPaid: true, reward: 1500, difficulty: "avancado", deadlineDays: -2, createdDaysAgo: 30,
  },
  {
    key: "livros", owner: "ler", title: "Plataforma de doação de livros para bibliotecas comunitárias",
    summary: "Doadores cadastram livros e as bibliotecas da rede pedem os títulos que precisam.",
    description: `Recebemos muitos livros, mas nem sempre os que as bibliotecas precisam. Queremos ligar doadores e bibliotecas.

## O que esperamos
- Cadastro de livros doados com foto da capa
- Lista de desejos de cada biblioteca
- Combinação automática entre doação e pedido
- Mapa com pontos de coleta

## Critérios de avaliação
- Funcionar em computadores antigos
- Código simples para voluntários manterem`,
    companyInfo: "Rede de 14 bibliotecas comunitárias em Fortaleza.",
    categories: ["Web", "Educação", "Impacto social"], technologies: ["HTML", "CSS", "JavaScript"],
    isPaid: false, difficulty: "iniciante", deadlineDays: 9, createdDaysAgo: 8,
  },
  {
    key: "horta", owner: "horta", title: "App para organizar mutirões e colheitas",
    summary: "Calendário de mutirões, divisão de tarefas e registro do que foi colhido e doado.",
    description: `Organizamos tudo por grupo de mensagens. Queremos um app simples para os mutirões.

## O que esperamos
- Calendário de mutirões com inscrição
- Lista de tarefas por canteiro
- Registro de colheita e doações

## Critérios de avaliação
- Uso fácil por pessoas mais velhas`,
    companyInfo: "Horta urbana mantida por 60 famílias.",
    categories: ["Mobile", "Impacto social"], technologies: ["Flutter", "Firebase"],
    isPaid: false, difficulty: "intermediario", deadlineDays: -15, createdDaysAgo: 45, winner: "bia",
  },
  {
    key: "landing", owner: "padaria", title: "Landing page de inauguração da nova unidade",
    summary: "Página de lançamento com contagem regressiva, mapa e cupom para os primeiros clientes.",
    description: `Vamos abrir a segunda unidade e queremos uma página de lançamento.

## O que esperamos
- Contagem regressiva para a inauguração
- Mapa e como chegar
- Cadastro para receber cupom de abertura

## Critérios de avaliação
- Carregar rápido no 4G
- Visual com a cara da padaria`,
    companyInfo: "Segunda unidade da Padaria Pão da Vila.",
    categories: ["Design", "Web"], technologies: ["Figma", "HTML", "CSS"],
    isPaid: true, reward: 450, difficulty: "iniciante", deadlineDays: -20, createdDaysAgo: 40, winner: "marina",
  },
  {
    key: "vacinas", owner: "patinhas", title: "Painel de controle de vacinas e castrações",
    summary: "Controle de vacinas, vermífugos e castrações de cada animal, com alertas de vencimento.",
    description: `Controlamos as vacinas em planilha e já perdemos datas importantes.

## O que esperamos
- Ficha de saúde por animal
- Alertas de vacinas e vermífugos vencendo
- Relatório mensal para prestação de contas

## Critérios de avaliação
- Dados seguros e com backup
- Funcionar no celular dos voluntários`,
    companyInfo: "ONG Patinhas do Bem, Sorocaba.",
    categories: ["Dashboard", "Impacto social"], technologies: ["Vue", "Node.js", "SQLite"],
    isPaid: false, difficulty: "avancado", deadlineDays: 30, createdDaysAgo: 1,
  },
  {
    key: "orcamento", owner: "costura", title: "Calculadora de orçamento de tecidos",
    summary: "Ferramenta que calcula metragem e preço de tecido por modelo e tamanho.",
    description: `Fazer orçamento leva tempo. Queremos uma calculadora simples.

## O que esperamos
- Escolha de modelo e tamanho
- Cálculo de metragem com margem de sobra
- Preço final com mão de obra
- Exportar orçamento em PDF

## Critérios de avaliação
- Cálculo correto e fácil de ajustar`,
    companyInfo: "Ateliê Costura Viva.",
    categories: ["Automação"], technologies: ["JavaScript", "HTML", "CSS"],
    isPaid: true, reward: 600, difficulty: "iniciante", deadlineDays: 5, createdDaysAgo: 10,
  },
  {
    key: "fidelidade", owner: "navalha", title: "Cartão fidelidade digital com QR Code",
    summary: "A cada corte o cliente ganha um selo. No décimo, o corte é por conta da casa.",
    description: `Nosso cartão de papel vive se perdendo. Queremos um cartão digital.

## O que esperamos
- Cadastro do cliente pelo celular
- Selo ao escanear QR Code no balcão
- Prêmio automático no décimo selo

## Critérios de avaliação
- Impossível burlar selos`,
    companyInfo: "Barbearia Navalha de Ouro.",
    categories: ["Web", "Fidelidade"], technologies: ["React", "Node.js", "QR Code"],
    isPaid: true, reward: 900, difficulty: "intermediario", deadlineDays: 16, createdDaysAgo: 3,
  },
  {
    key: "chatbot", owner: "ler", title: "Assistente de dúvidas para voluntários",
    summary: "Um assistente que responde as dúvidas mais comuns de novos voluntários com base no nosso manual.",
    description: `Novos voluntários sempre fazem as mesmas perguntas. Queremos um assistente que responda com base no manual.

## O que esperamos
- Responder perguntas a partir do manual em PDF
- Encaminhar para um humano quando não souber

## Critérios de avaliação
- Respostas corretas e em linguagem simples`,
    companyInfo: "Instituto Ler é Viver.",
    categories: ["Automação", "Educação"], technologies: ["Python", "FastAPI"],
    isPaid: false, difficulty: "intermediario", deadlineDays: -10, createdDaysAgo: 35, winner: "gabi",
  },
];

const SUBMISSIONS: { project: string; dev: string; message: string; daysAgo: number }[] = [
  { project: "agenda", dev: "rafa", message: "Agenda completa com bloqueio de folgas, lembretes por e-mail e relatório de faltas. Deixei um vídeo curto no README mostrando o fluxo da recepção.", daysAgo: 4 },
  { project: "agenda", dev: "joao", message: "Foquei no back-end: API de horários sem conflito, testes automatizados e lembretes agendados.", daysAgo: 3 },
  { project: "agenda", dev: "bia", message: "App em React Native com agendamento em 3 toques e modo escuro.", daysAgo: 3 },
  { project: "horta", dev: "bia", message: "App em Flutter com calendário de mutirões, tarefas por canteiro e registro de colheita offline.", daysAgo: 20 },
  { project: "horta", dev: "leo", message: "Versão simples com calendário e inscrição nos mutirões.", daysAgo: 18 },
  { project: "landing", dev: "rafa", message: "Landing com contagem regressiva, mapa interativo e cupom. Nota 98 no Lighthouse mobile.", daysAgo: 25 },
  { project: "landing", dev: "camila", message: "Proposta visual completa no Figma e página em HTML e CSS puro.", daysAgo: 24 },
  { project: "chatbot", dev: "gabi", message: "Assistente com busca no manual e encaminhamento para humano quando a confiança é baixa.", daysAgo: 15 },
  { project: "cardapio", dev: "rafa", message: "Primeira versão do cardápio com carrinho e envio para o WhatsApp. Painel de preços em andamento.", daysAgo: 1 },
  { project: "livros", dev: "victor", message: "Cadastro de livros e lista de desejos funcionando, só com HTML, CSS e JavaScript.", daysAgo: 2 },
  { project: "orcamento", dev: "camila", message: "Calculadora com tabela de modelos editável e exportação em PDF.", daysAgo: 1 },
  { project: "landing", dev: "marina", message: "Landing acessível com contagem regressiva, mapa e cupom de inauguração. Testei com leitor de tela e em celulares mais simples, e deixei o texto fácil de trocar sem mexer no código.", daysAgo: 26 },
  { project: "orcamento", dev: "marina", message: "Calculadora em React com tabela de modelos editável e exportação em PDF. Ainda vou ajustar o arredondamento da metragem antes do prazo.", daysAgo: 2 },
];

const COMMENTS: { project: string; author: string; content: string; replies?: { author: string; content: string }[] }[] = [
  { project: "cardapio", author: "marina", content: "O painel de preços pode ser uma planilha do Google ou precisa ser dentro do sistema?", replies: [{ author: "padaria", content: "Pode ser planilha, contanto que eu consiga mudar pelo celular!" }, { author: "marina", content: "Perfeito, assim fica bem mais simples de manter." }] },
  { project: "cardapio", author: "joao", content: "Vocês têm fotos dos produtos ou podemos usar imagens de exemplo?", replies: [{ author: "padaria", content: "Temos fotos sim, envio para quem participar." }] },
  { project: "adocao", author: "bia", content: "Os voluntários usam mais celular ou computador?", replies: [{ author: "patinhas", content: "Quase todos usam celular." }] },
  { project: "adocao", author: "gabi", content: "Posso ajudar com a parte do banco de dados se alguém quiser formar dupla." },
  { project: "livros", author: "victor", content: "Dá para usar o mapa do OpenStreetMap?", replies: [{ author: "ler", content: "Pode sim, preferimos ferramentas gratuitas." }] },
  { project: "vacinas", author: "marina", content: "Quantos animais vocês têm cadastrados hoje, mais ou menos?", replies: [{ author: "patinhas", content: "Uns 120, mas já passamos de 200 no inverno." }] },
  { project: "fidelidade", author: "rafa", content: "O QR Code fica fixo no balcão ou muda a cada atendimento?" },
  { project: "agenda", author: "camila", content: "Esse desafio ficou incrível, ansiosa pelo resultado!" },
];

const XP_LABELS = [
  ["daily", "Acesso diário", 5],
  ["comment", "Comentou em um desafio", 2],
  ["submission", "Enviou uma solução", 25],
  ["daily", "Acesso diário (sequência)", 9],
] as const;

export async function seed() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = new Map<string, User>();

  for (const [index, u] of USERS.entries()) {
    const user = await User.create({
      username: u.username,
      email: u.email,
      passwordHash,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      orgName: u.orgName ?? null,
      isVerified: true,
      headline: u.headline ?? null,
      bio: u.bio ?? null,
      location: u.location ?? null,
      skills: u.skills ?? [],
      github: u.github ?? null,
      linkedin: u.linkedin ?? null,
      instagram: u.instagram ?? null,
      website: u.website ?? null,
      xp: u.xp ?? 0,
      level: levelFromXp(u.xp ?? 0),
      streak: u.streak ?? 0,
      bestStreak: Math.max(u.streak ?? 0, 7),
      lastActiveDate: new Date(Date.now() - DAY).toISOString().slice(0, 10),
      createdAt: new Date(Date.now() - (120 - index * 5) * DAY),
    });
    users.set(u.key, user);

    // Histórico de XP distribuído nos últimos 30 dias (alimenta gráfico e ranking mensal).
    let remaining = u.xp ?? 0;
    const events: { userId: number; amount: number; reason: string; label: string; createdAt: Date }[] = [];
    let day = 0;
    while (remaining > 0 && day < 60) {
      const [reason, label, amount] = XP_LABELS[(day + index) % XP_LABELS.length];
      const value = Math.min(remaining, day % 9 === 0 ? amount * 4 : amount);
      events.push({ userId: user.id, amount: value, reason, label, createdAt: new Date(Date.now() - (day % 30) * DAY - index * 3600_000) });
      remaining -= value;
      day++;
    }
    if (remaining > 0) events.push({ userId: user.id, amount: remaining, reason: "legacy", label: "XP acumulado", createdAt: new Date(Date.now() - 45 * DAY) });
    await XpEvent.bulkCreate(events);
  }

  const projects = new Map<string, Project>();
  for (const p of PROJECTS) {
    const project = await Project.create({
      ownerId: users.get(p.owner)!.id,
      title: p.title,
      summary: p.summary,
      description: p.description,
      companyInfo: p.companyInfo,
      categories: p.categories,
      technologies: p.technologies,
      isPaid: p.isPaid,
      reward: p.reward ?? null,
      difficulty: p.difficulty,
      deadline: daysFromNow(p.deadlineDays),
      views: 40 + Math.floor(Math.random() * 300),
      createdAt: new Date(Date.now() - p.createdDaysAgo * DAY),
    });
    projects.set(p.key, project);
  }

  for (const s of SUBMISSIONS) {
    const project = projects.get(s.project)!;
    const dev = users.get(s.dev)!;
    await Submission.create({
      projectId: project.id,
      devId: dev.id,
      repoUrl: `https://github.com/${dev.username.replace(".", "-")}/${s.project}`,
      demoUrl: `https://${s.project}-${dev.username.replace(".", "-")}.vercel.app`,
      message: s.message,
      createdAt: new Date(Date.now() - s.daysAgo * DAY),
    });
    await project.increment("submissionsCount", { silent: true });
  }

  for (const p of PROJECTS.filter((p) => p.winner)) {
    const project = projects.get(p.key)!;
    const winner = await Submission.findOne({ where: { projectId: project.id, devId: users.get(p.winner!)!.id } });
    if (!winner) continue;
    await Submission.update({ status: "not_selected" }, { where: { projectId: project.id } });
    winner.status = "winner";
    winner.feedback = "Entrega caprichada, fácil de usar e muito bem documentada. Obrigado!";
    await winner.save();
    await project.update({ status: "closed", winnerSubmissionId: winner.id, closedAt: daysFromNow(p.deadlineDays + 3) });
  }

  for (const c of COMMENTS) {
    const project = projects.get(c.project)!;
    const root = await Comment.create({ projectId: project.id, authorId: users.get(c.author)!.id, content: c.content });
    let count = 1;
    for (const r of c.replies ?? []) {
      await Comment.create({ projectId: project.id, authorId: users.get(r.author)!.id, parentId: root.id, content: r.content });
      count++;
    }
    await project.increment("commentsCount", { by: count, silent: true });
  }

  const likers = ["marina", "gabi", "rafa", "bia", "joao", "camila", "leo", "victor"];
  for (const [index, project] of [...projects.values()].entries()) {
    const amount = (index * 3 + 4) % likers.length;
    for (const key of likers.slice(0, amount + 2)) {
      await Like.create({ userId: users.get(key)!.id, projectId: project.id });
    }
    await project.update({ likesCount: amount + 2 }, { silent: true });
  }

  const marina = users.get("marina")!;
  await Bookmark.bulkCreate([
    { userId: marina.id, projectId: projects.get("adocao")!.id },
    { userId: marina.id, projectId: projects.get("orcamento")!.id },
    { userId: marina.id, projectId: projects.get("fidelidade")!.id },
  ]);

  const badgeSets: Record<string, string[]> = {
    marina: ["first-login", "commenter", "first-submission", "first-win"],
    gabi: ["first-login", "first-submission", "first-win", "social-impact", "streak-7", "level-5"],
    rafa: ["first-login", "first-submission", "first-win", "streak-7", "level-5"],
    bia: ["first-login", "first-submission", "first-win", "social-impact"],
    joao: ["first-login", "first-submission"],
    camila: ["first-login", "first-submission"],
    leo: ["first-login", "first-submission"],
    victor: ["first-login", "first-submission"],
    padaria: ["first-login", "first-project"],
    patinhas: ["first-login", "first-project"],
    costura: ["first-login", "first-project"],
    navalha: ["first-login", "first-project"],
    ler: ["first-login", "first-project"],
    horta: ["first-login", "first-project"],
  };
  for (const [key, badges] of Object.entries(badgeSets)) {
    await UserBadge.bulkCreate(badges.map((badgeId) => ({ userId: users.get(key)!.id, badgeId })));
  }

  const padaria = users.get("padaria")!;
  const patinhas = users.get("patinhas")!;
  await Notification.bulkCreate([
    { userId: marina.id, actorId: padaria.id, type: "reply", title: "Padaria Pão da Vila respondeu seu comentário", body: "Pode ser planilha, contanto que eu consiga mudar pelo celular!", link: `/desafios/${projects.get("cardapio")!.id}#comentarios`, createdAt: new Date(Date.now() - 3 * 3600_000) },
    { userId: marina.id, actorId: patinhas.id, type: "reply", title: "ONG Patinhas do Bem respondeu seu comentário", body: "Uns 120, mas já passamos de 200 no inverno.", link: `/desafios/${projects.get("vacinas")!.id}#comentarios`, createdAt: new Date(Date.now() - 20 * 3600_000) },
    { userId: marina.id, type: "deadline", title: "\"Calculadora de orçamento de tecidos\" encerra em 5 dias", body: "Você ainda pode ajustar sua solução até o prazo.", link: `/desafios/${projects.get("orcamento")!.id}`, createdAt: new Date(Date.now() - 26 * 3600_000) },
    { userId: marina.id, actorId: padaria.id, type: "winner", title: "Sua solução venceu \"Landing page de inauguração da nova unidade\"!", body: "+100 XP e um novo case no seu portfólio.", link: `/desafios/${projects.get("landing")!.id}`, createdAt: new Date(Date.now() - 17 * DAY), readAt: new Date() },
    { userId: marina.id, type: "badge", title: "Nova conquista: Boa conversa", body: "Fez 10 comentários em desafios.", link: "/u/marina.dev", createdAt: new Date(Date.now() - 3 * DAY), readAt: new Date() },
    { userId: padaria.id, actorId: users.get("rafa")!.id, type: "submission", title: "Nova solução de Rafael Torres em \"Cardápio digital com pedidos pelo WhatsApp\"", body: "Primeira versão do cardápio com carrinho e envio para o WhatsApp.", link: `/desafios/${projects.get("cardapio")!.id}#solucoes`, createdAt: new Date(Date.now() - DAY) },
    { userId: padaria.id, actorId: marina.id, type: "comment", title: "Marina Alves comentou em \"Cardápio digital com pedidos pelo WhatsApp\"", body: "O painel de preços pode ser uma planilha do Google?", link: `/desafios/${projects.get("cardapio")!.id}#comentarios`, createdAt: new Date(Date.now() - 2 * DAY) },
    { userId: patinhas.id, actorId: users.get("bia")!.id, type: "comment", title: "Beatriz Nunes comentou em \"Site de adoção com fila de interessados\"", body: "Os voluntários usam mais celular ou computador?", link: `/desafios/${projects.get("adocao")!.id}#comentarios`, createdAt: new Date(Date.now() - 5 * 3600_000) },
  ]);
}

export async function seedIfEmpty() {
  if ((await User.count()) > 0) return;
  console.info("   banco vazio: criando dados de demonstração…");
  await seed();
  console.info(`   pronto! entre com dev@hastydev.com, mei@hastydev.com ou ong@hastydev.com (senha: ${DEMO_PASSWORD})`);
}

// Execução direta: `npm run seed` recria o banco do zero.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  (async () => {
    await syncDatabase({ force: true });
    await seed();
    console.info(`Banco recriado com dados de demonstração. Senha das contas: ${DEMO_PASSWORD}`);
    await sequelize.close();
  })().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
