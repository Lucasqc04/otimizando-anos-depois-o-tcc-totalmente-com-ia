import type { Difficulty, ProjectStatus, Role } from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  dev: "Dev",
  mei: "MEI",
  ong: "ONG",
  admin: "Admin",
};

export const ROLE_DESCRIPTION: Record<Exclude<Role, "admin">, string> = {
  dev: "Quero resolver desafios, montar portfólio e ganhar prêmios.",
  mei: "Tenho um pequeno negócio e preciso de uma solução digital.",
  ong: "Represento uma organização social e busco ajuda voluntária.",
};

export const DIFFICULTY: Record<Difficulty, { label: string; xp: number; bars: number }> = {
  iniciante: { label: "Iniciante", xp: 100, bars: 1 },
  intermediario: { label: "Intermediário", xp: 200, bars: 2 },
  avancado: { label: "Avançado", xp: 350, bars: 3 },
};

export const STATUS: Record<ProjectStatus, { label: string; tone: "open" | "review" | "closed" }> = {
  open: { label: "Recebendo soluções", tone: "open" },
  reviewing: { label: "Em avaliação", tone: "review" },
  closed: { label: "Encerrado", tone: "closed" },
};

export const CATEGORY_SUGGESTIONS = [
  "Web", "Mobile", "E-commerce", "Agendamento", "Dashboard", "Automação", "Design",
  "Impacto social", "Educação", "Saúde", "Fidelidade", "Marketing", "Dados",
];

export const TECH_SUGGESTIONS = [
  "React", "Next.js", "Vue", "Angular", "Svelte", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind",
  "Node.js", "Express", "NestJS", "Python", "FastAPI", "Django", "PHP", "Laravel", "Java", "Spring",
  "C#", ".NET", "Go", "Flutter", "React Native", "Kotlin", "Swift", "PostgreSQL", "MySQL", "SQLite",
  "MongoDB", "Firebase", "Supabase", "Docker", "Figma", "WordPress", "QR Code",
];

export const SORT_OPTIONS = [
  { value: "recent", label: "Mais recentes" },
  { value: "deadline", label: "Prazo mais próximo" },
  { value: "reward", label: "Maior recompensa" },
  { value: "popular", label: "Mais populares" },
] as const;
