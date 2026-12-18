import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { Op, fn, col, literal } from "sequelize";
import { z } from "zod";
import { ContactMessage, Project, Submission, User, XpEvent } from "../db/models.js";
import { optionalAuth } from "../lib/auth.js";
import { BADGES, XP_RULES, levelTitle, xpForLevel } from "../lib/gamification.js";
import { sendMail } from "../lib/mailer.js";
import { publicUser } from "../lib/serializers.js";
import { cleanText } from "../lib/text.js";
import { emailSchema } from "../lib/validate.js";
import { env } from "../config/env.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true, service: "hastydev-api", time: new Date().toISOString() });
});

/** Números reais da plataforma para a página inicial. */
router.get("/stats", async (_req, res) => {
  const now = new Date();
  const [openProjects, devs, orgs, submissions, closed, rewardsPaid] = await Promise.all([
    Project.count({ where: { status: "open", deadline: { [Op.gte]: now } } }),
    User.count({ where: { role: "dev", isVerified: true } }),
    User.count({ where: { role: { [Op.in]: ["mei", "ong"] }, isVerified: true } }),
    Submission.count(),
    Project.count({ where: { status: "closed" } }),
    Project.sum("reward", { where: { status: "closed", isPaid: true } }),
  ]);
  res.json({ openProjects, devs, orgs, submissions, closedProjects: closed, rewardsPaid: Number(rewardsPaid ?? 0) });
});

router.get("/leaderboard", optionalAuth, async (req, res) => {
  const { period, limit } = z
    .object({ period: z.enum(["all", "month", "week"]).default("all"), limit: z.coerce.number().int().min(1).max(100).default(50) })
    .parse(req.query);

  const winsLiteral = literal(`(SELECT COUNT(*) FROM submissions AS s WHERE s.devId = User.id AND s.status = 'winner')`);

  if (period === "all") {
    const users = await User.findAll({
      where: { role: "dev", isVerified: true },
      attributes: { include: [[winsLiteral, "wins"]] },
      order: [["xp", "DESC"], ["createdAt", "ASC"]],
      limit,
    });
    const items = users.map((u, i) => ({ position: i + 1, user: publicUser(u), score: u.xp, wins: Number(u.get("wins") ?? 0) }));
    const me = req.user && req.user.role === "dev" && !items.some((i) => i.user.id === req.user!.id)
      ? { position: (await User.count({ where: { role: "dev", xp: { [Op.gt]: req.user.xp } } })) + 1, user: publicUser(req.user), score: req.user.xp }
      : null;
    res.json({ period, items, me });
    return;
  }

  const since = new Date();
  if (period === "month") since.setDate(1);
  else since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);

  const rows = (await XpEvent.findAll({
    where: { createdAt: { [Op.gte]: since } },
    attributes: ["userId", [fn("SUM", col("amount")), "score"]],
    include: [{ model: User, as: "user", where: { role: "dev", isVerified: true }, required: true, attributes: [] }],
    group: ["userId"],
    order: [[literal("score"), "DESC"]],
    limit,
    raw: true,
  })) as unknown as { userId: number; score: number }[];

  const users = await User.findAll({ where: { id: { [Op.in]: rows.map((r) => r.userId) } }, attributes: { include: [[winsLiteral, "wins"]] } });
  const byId = new Map(users.map((u) => [u.id, u]));
  const items = rows
    .filter((r) => byId.has(r.userId))
    .map((r, i) => ({ position: i + 1, user: publicUser(byId.get(r.userId)!), score: Number(r.score), wins: Number(byId.get(r.userId)!.get("wins") ?? 0) }));
  res.json({ period, items, me: null });
});

/** Regras públicas de gamificação: níveis, XP por ação e conquistas. */
router.get("/gamification", (_req, res) => {
  const levels = Array.from({ length: 12 }, (_, i) => ({ level: i + 1, xp: xpForLevel(i + 1), title: levelTitle(i + 1) }));
  res.json({
    levels,
    rules: XP_RULES,
    badges: BADGES.map(({ id, name, description, icon, audience }) => ({ id, name, description, icon, audience })),
  });
});

const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: env.isProduction ? 5 : 100, message: { error: "Você já enviou várias mensagens. Tente de novo mais tarde." } });

router.post("/contact", contactLimiter, async (req, res) => {
  const data = z
    .object({
      name: z.string().trim().min(2, "Informe seu nome.").max(120),
      email: emailSchema,
      subject: z.string().trim().min(3, "Informe o assunto.").max(160),
      message: z.string().trim().min(10, "Escreva pelo menos 10 caracteres.").max(3000),
      website: z.string().max(0).optional(), // armadilha para robôs
    })
    .parse(req.body);

  const saved = await ContactMessage.create({ name: data.name, email: data.email, subject: cleanText(data.subject), message: cleanText(data.message) });
  if (env.smtpConfigured && env.SMTP_USER) {
    await sendMail(env.SMTP_USER, {
      subject: `[Contato] ${saved.subject}`,
      html: `<p><strong>${saved.name}</strong> (${saved.email}) escreveu:</p><p>${saved.message.replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`,
      text: `${saved.name} (${saved.email}) escreveu:\n\n${saved.message}`,
    }).catch(() => undefined);
  }
  res.status(201).json({ ok: true });
});

export default router;
