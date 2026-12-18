import { Op } from "sequelize";
import { Comment, Project, Submission, User, UserBadge, XpEvent, type Difficulty } from "../db/models.js";
import { notify } from "./notify.js";

/* ───────────── Níveis ───────────── */

/** XP total necessário para alcançar um nível. Nível 1 = 0 XP, 2 = 50, 3 = 150, 4 = 300… */
export const xpForLevel = (level: number) => 25 * (level - 1) * level;

export function levelFromXp(xp: number) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

const TITLES: [number, string][] = [
  [11, "Lenda"],
  [9, "Especialista"],
  [7, "Sênior"],
  [5, "Pleno"],
  [3, "Júnior"],
  [1, "Estagiário"],
];

export const levelTitle = (level: number) => TITLES.find(([min]) => level >= min)?.[1] ?? "Estagiário";

export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const floor = xpForLevel(level);
  const ceil = xpForLevel(level + 1);
  return { level, title: levelTitle(level), current: xp - floor, needed: ceil - floor, nextLevelXp: ceil };
}

/* ───────────── Regras de XP ───────────── */

export const XP_RULES = {
  dailyLogin: 5,
  streakBonusPerDay: 2,
  streakBonusMax: 10,
  publishProject: 20,
  submitSolution: 25,
  comment: 2,
  commentDailyCap: 5,
  likeReceived: 1,
  chooseWinner: 30,
  win: { iniciante: 100, intermediario: 200, avancado: 350 } satisfies Record<Difficulty, number>,
};

/* ───────────── Conquistas ───────────── */

export type BadgeId =
  | "first-login"
  | "first-submission"
  | "first-win"
  | "hat-trick"
  | "social-impact"
  | "streak-7"
  | "level-5"
  | "commenter"
  | "first-project"
  | "mentor"
  | "popular";

export interface BadgeDef {
  id: BadgeId;
  name: string;
  description: string;
  icon: string;
  xp: number;
  audience: "dev" | "org" | "all";
}

export const BADGES: BadgeDef[] = [
  { id: "first-login", name: "Primeiro passo", description: "Entrou na HastyDEV pela primeira vez.", icon: "footprints", xp: 10, audience: "all" },
  { id: "first-submission", name: "Mão na massa", description: "Enviou a primeira solução para um desafio.", icon: "rocket", xp: 20, audience: "dev" },
  { id: "first-win", name: "Primeira vitória", description: "Teve uma solução escolhida como vencedora.", icon: "trophy", xp: 50, audience: "dev" },
  { id: "hat-trick", name: "Hat-trick", description: "Venceu três desafios.", icon: "crown", xp: 100, audience: "dev" },
  { id: "social-impact", name: "Impacto social", description: "Venceu um desafio de uma ONG.", icon: "heart-handshake", xp: 40, audience: "dev" },
  { id: "streak-7", name: "Constância", description: "Acessou a plataforma 7 dias seguidos.", icon: "flame", xp: 30, audience: "all" },
  { id: "level-5", name: "Pleno de respeito", description: "Chegou ao nível 5.", icon: "gem", xp: 0, audience: "all" },
  { id: "commenter", name: "Boa conversa", description: "Fez 10 comentários em desafios.", icon: "messages-square", xp: 15, audience: "all" },
  { id: "first-project", name: "Primeiro desafio", description: "Publicou o primeiro desafio.", icon: "megaphone", xp: 20, audience: "org" },
  { id: "mentor", name: "Mão estendida", description: "Escolheu vencedores em três desafios.", icon: "hand-heart", xp: 50, audience: "org" },
  { id: "popular", name: "Em alta", description: "Publicou um desafio com 10 curtidas.", icon: "sparkles", xp: 25, audience: "org" },
];

const badgeById = new Map(BADGES.map((badge) => [badge.id, badge]));

/* ───────────── Coletor de recompensas (devolvido ao front para celebrar) ───────────── */

export interface Rewards {
  xp: number;
  levelUp: { level: number; title: string } | null;
  badges: Pick<BadgeDef, "id" | "name" | "description" | "icon">[];
}

export const emptyRewards = (): Rewards => ({ xp: 0, levelUp: null, badges: [] });

export async function awardXp(
  userId: number,
  amount: number,
  reason: string,
  label: string,
  rewards: Rewards = emptyRewards(),
  refId: number | null = null,
): Promise<Rewards> {
  if (amount <= 0) return rewards;
  const user = await User.findByPk(userId);
  if (!user) return rewards;

  const previousLevel = user.level;
  user.xp += amount;
  user.level = levelFromXp(user.xp);
  await user.save();
  await XpEvent.create({ userId, amount, reason, label, refId });

  rewards.xp += amount;
  if (user.level > previousLevel) {
    rewards.levelUp = { level: user.level, title: levelTitle(user.level) };
    await notify({
      userId,
      type: "level_up",
      title: `Você chegou ao nível ${user.level}: ${levelTitle(user.level)}`,
      body: "Continue resolvendo desafios para subir no ranking.",
      link: `/u/${user.username}`,
    });
    if (user.level >= 5) await grantBadge(userId, "level-5", rewards);
  }
  return rewards;
}

export async function grantBadge(userId: number, badgeId: BadgeId, rewards: Rewards = emptyRewards()) {
  const def = badgeById.get(badgeId);
  if (!def) return rewards;
  const [, created] = await UserBadge.findOrCreate({ where: { userId, badgeId } });
  if (!created) return rewards;

  rewards.badges.push({ id: def.id, name: def.name, description: def.description, icon: def.icon });
  const user = await User.findByPk(userId, { attributes: ["username"] });
  await notify({
    userId,
    type: "badge",
    title: `Nova conquista: ${def.name}`,
    body: def.description,
    link: user ? `/u/${user.username}` : null,
  });
  if (def.xp > 0) await awardXp(userId, def.xp, "badge", `Conquista: ${def.name}`, rewards);
  return rewards;
}

/** Verifica conquistas que dependem de contagens. Barato o bastante para rodar após cada ação. */
export async function checkCountBadges(userId: number, rewards: Rewards) {
  const [submissions, wins, ongWins, comments, projects, chosen, popular] = await Promise.all([
    Submission.count({ where: { devId: userId } }),
    Submission.count({ where: { devId: userId, status: "winner" } }),
    Submission.count({
      where: { devId: userId, status: "winner" },
      include: [{ model: Project, as: "project", required: true, include: [{ model: User, as: "owner", where: { role: "ong" }, required: true }] }],
    }),
    Comment.count({ where: { authorId: userId, isDeleted: false } }),
    Project.count({ where: { ownerId: userId } }),
    Project.count({ where: { ownerId: userId, status: "closed", winnerSubmissionId: { [Op.ne]: null } } }),
    Project.count({ where: { ownerId: userId, likesCount: { [Op.gte]: 10 } } }),
  ]);

  if (submissions >= 1) await grantBadge(userId, "first-submission", rewards);
  if (wins >= 1) await grantBadge(userId, "first-win", rewards);
  if (wins >= 3) await grantBadge(userId, "hat-trick", rewards);
  if (ongWins >= 1) await grantBadge(userId, "social-impact", rewards);
  if (comments >= 10) await grantBadge(userId, "commenter", rewards);
  if (projects >= 1) await grantBadge(userId, "first-project", rewards);
  if (chosen >= 3) await grantBadge(userId, "mentor", rewards);
  if (popular >= 1) await grantBadge(userId, "popular", rewards);
  return rewards;
}

/* ───────────── Sequência diária ───────────── */

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Registra o acesso do dia: atualiza a sequência e dá XP uma vez por dia. */
export async function registerDailyActivity(user: User): Promise<Rewards> {
  const rewards = emptyRewards();
  const today = isoDate(new Date());
  if (user.lastActiveDate === today) return rewards;

  const yesterday = isoDate(new Date(Date.now() - 86_400_000));
  const isFirstEver = user.lastActiveDate === null;
  user.streak = user.lastActiveDate === yesterday ? user.streak + 1 : 1;
  user.bestStreak = Math.max(user.bestStreak, user.streak);
  user.lastActiveDate = today;
  await user.save();

  const bonus = Math.min((user.streak - 1) * XP_RULES.streakBonusPerDay, XP_RULES.streakBonusMax);
  const label = user.streak > 1 ? `Acesso diário (${user.streak} dias seguidos)` : "Acesso diário";
  await awardXp(user.id, XP_RULES.dailyLogin + bonus, "daily", label, rewards);

  if (isFirstEver) await grantBadge(user.id, "first-login", rewards);
  if (user.streak >= 7) await grantBadge(user.id, "streak-7", rewards);
  await user.reload();
  return rewards;
}

export async function commentXpToday(userId: number) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return XpEvent.count({ where: { userId, reason: "comment", createdAt: { [Op.gte]: start } } });
}
