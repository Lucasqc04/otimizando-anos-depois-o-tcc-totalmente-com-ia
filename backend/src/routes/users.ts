import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import sharp from "sharp";
import { Op } from "sequelize";
import { z } from "zod";
import { Bookmark, Comment, Like, Project, Submission, User, UserBadge, XpEvent } from "../db/models.js";
import { isOrg, optionalAuth, requireAuth } from "../lib/auth.js";
import { HttpError, badRequest, notFound } from "../lib/errors.js";
import { BADGES } from "../lib/gamification.js";
import { computedStatus, profileUser, projectCard, publicUser, selfUser } from "../lib/serializers.js";
import { cleanText, emptyToNull, normalizeTags } from "../lib/text.js";
import { AVATAR_DIR, avatarUpload, safeJoin } from "../lib/upload.js";
import { optionalUrl, usernameSchema } from "../lib/validate.js";
import { serializeCards } from "./projects.js";

const router = Router();

/* ───────────── Perfil próprio ───────────── */

const handleOrUrl = z.string().trim().max(200).optional().nullable();

const updateSchema = z.object({
  firstName: z.string().trim().min(2, "Informe seu nome.").max(60),
  lastName: z.string().trim().min(2, "Informe seu sobrenome.").max(60),
  username: usernameSchema,
  orgName: z.string().trim().max(120).optional().nullable(),
  headline: z.string().trim().max(120).optional().nullable(),
  bio: z.string().trim().max(1500).optional().nullable(),
  location: z.string().trim().max(80).optional().nullable(),
  skills: z.array(z.string()).max(15).optional(),
  github: handleOrUrl,
  linkedin: handleOrUrl,
  instagram: handleOrUrl,
  whatsapp: z.string().trim().regex(/^[0-9+()\s-]{0,20}$/, "Use apenas números, espaço, parênteses, + ou -.").optional().nullable(),
  website: optionalUrl,
});

router.patch("/me", requireAuth, async (req, res) => {
  const data = updateSchema.parse(req.body);
  const user = req.user!;

  if (data.username !== user.username) {
    const taken = await User.findOne({ where: { username: data.username } });
    if (taken) throw new HttpError(409, "Esse nome de usuário já está em uso.", "USERNAME_TAKEN", { fields: { username: "Esse nome de usuário já está em uso." } });
  }
  if (isOrg(user) && !data.orgName?.trim()) {
    throw new HttpError(400, "Revise os campos destacados.", "VALIDATION", { fields: { orgName: "Informe o nome do negócio ou da organização." } });
  }

  await user.update({
    firstName: data.firstName,
    lastName: data.lastName,
    username: data.username,
    orgName: isOrg(user) ? emptyToNull(data.orgName) ?? null : null,
    headline: emptyToNull(data.headline ? cleanText(data.headline) : data.headline) ?? null,
    bio: emptyToNull(data.bio ? cleanText(data.bio) : data.bio) ?? null,
    location: emptyToNull(data.location) ?? null,
    skills: normalizeTags(data.skills, 15),
    github: emptyToNull(data.github) ?? null,
    linkedin: emptyToNull(data.linkedin) ?? null,
    instagram: emptyToNull(data.instagram) ?? null,
    whatsapp: emptyToNull(data.whatsapp) ?? null,
    website: emptyToNull(data.website ?? null) ?? null,
  });
  res.json({ user: selfUser(user) });
});

router.post("/me/avatar", requireAuth, avatarUpload.single("avatar"), async (req, res) => {
  if (!req.file) throw badRequest("Selecione uma imagem.");
  const user = req.user!;
  const fileName = `${user.id}-${crypto.randomBytes(6).toString("hex")}.webp`;
  try {
    await sharp(req.file.buffer).rotate().resize(320, 320, { fit: "cover" }).webp({ quality: 82 }).toFile(path.join(AVATAR_DIR, fileName));
  } catch {
    throw badRequest("Não conseguimos ler essa imagem. Tente outro arquivo.");
  }
  if (user.avatarPath) fs.rmSync(safeJoin(AVATAR_DIR, user.avatarPath), { force: true });
  user.avatarPath = fileName;
  await user.save();
  res.json({ user: selfUser(user) });
});

router.delete("/me/avatar", requireAuth, async (req, res) => {
  const user = req.user!;
  if (user.avatarPath) fs.rmSync(safeJoin(AVATAR_DIR, user.avatarPath), { force: true });
  user.avatarPath = null;
  await user.save();
  res.json({ user: selfUser(user) });
});

/* ───────────── Painel ───────────── */

router.get("/me/dashboard", requireAuth, async (req, res) => {
  const user = req.user!;
  const recentXp = await XpEvent.findAll({ where: { userId: user.id }, order: [["createdAt", "DESC"]], limit: 8 });
  const xpEvents = recentXp.map((e) => ({ id: e.id, amount: e.amount, label: e.label, reason: e.reason, createdAt: e.createdAt }));

  const startOfWeek = new Date(Date.now() - 6 * 86_400_000);
  startOfWeek.setHours(0, 0, 0, 0);
  const weekEvents = await XpEvent.findAll({ where: { userId: user.id, createdAt: { [Op.gte]: startOfWeek } }, attributes: ["amount", "createdAt"] });
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(startOfWeek.getTime() + i * 86_400_000);
    const key = day.toDateString();
    return { date: day.toISOString().slice(0, 10), xp: weekEvents.filter((e) => e.createdAt.toDateString() === key).reduce((sum, e) => sum + e.amount, 0) };
  });

  if (isOrg(user)) {
    const projects = await Project.findAll({ where: { ownerId: user.id }, include: [{ model: User, as: "owner" }], order: [["createdAt", "DESC"]] });
    const projectIds = projects.map((p) => p.id);
    const recentSubmissions = projectIds.length
      ? await Submission.findAll({
          where: { projectId: { [Op.in]: projectIds } },
          include: [{ model: User, as: "dev" }, { model: Project, as: "project", attributes: ["id", "title"] }],
          order: [["createdAt", "DESC"]],
          limit: 6,
        })
      : [];
    const needsReview = projects.filter((p) => computedStatus(p) === "reviewing" || (computedStatus(p) === "open" && p.submissionsCount > 0));
    res.json({
      kind: "org",
      stats: {
        projects: projects.length,
        open: projects.filter((p) => computedStatus(p) === "open").length,
        submissions: projects.reduce((sum, p) => sum + p.submissionsCount, 0),
        closed: projects.filter((p) => p.status === "closed").length,
        views: projects.reduce((sum, p) => sum + p.views, 0),
      },
      needsReview: needsReview.slice(0, 5).map((p) => projectCard(p)),
      projects: projects.slice(0, 6).map((p) => projectCard(p)),
      recentSubmissions: recentSubmissions.map((s) => ({
        id: s.id,
        createdAt: s.createdAt,
        project: s.project ? { id: s.project.id, title: s.project.title } : null,
        dev: s.dev ? publicUser(s.dev) : null,
      })),
      xpEvents,
      week,
    });
    return;
  }

  const [submissions, wins, rankAbove, bookmarks] = await Promise.all([
    Submission.count({ where: { devId: user.id } }),
    Submission.count({ where: { devId: user.id, status: "winner" } }),
    User.count({ where: { role: "dev", xp: { [Op.gt]: user.xp } } }),
    Bookmark.findAll({ where: { userId: user.id }, attributes: ["projectId"] }),
  ]);

  const open = await Project.findAll({
    where: { status: "open", deadline: { [Op.gte]: new Date() } },
    include: [{ model: User, as: "owner" }],
    order: [["createdAt", "DESC"]],
    limit: 60,
  });
  const mine = new Set((await Submission.findAll({ where: { devId: user.id }, attributes: ["projectId"] })).map((s) => s.projectId));
  const skills = new Set(user.skills.map((s) => s.toLowerCase()));
  const recommended = open
    .filter((p) => !mine.has(p.id))
    .map((p) => ({ p, score: p.technologies.filter((t) => skills.has(t.toLowerCase())).length * 10 + (p.difficulty === "iniciante" && user.level < 4 ? 3 : 0) + p.likesCount * 0.1 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ p }) => p);

  const watched = new Set([...mine, ...bookmarks.map((b) => b.projectId)]);
  const soon = open
    .filter((p) => watched.has(p.id) && new Date(p.deadline).getTime() - Date.now() < 7 * 86_400_000)
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 4);

  res.json({
    kind: "dev",
    stats: { submissions, wins, rank: rankAbove + 1, streak: user.streak, bestStreak: user.bestStreak },
    recommended: await serializeCards(recommended, user.id),
    deadlines: await serializeCards(soon, user.id),
    xpEvents,
    week,
  });
});

router.get("/me/submissions", requireAuth, async (req, res) => {
  const submissions = await Submission.findAll({
    where: { devId: req.user!.id },
    include: [{ model: Project, as: "project", include: [{ model: User, as: "owner" }] }],
    order: [["updatedAt", "DESC"]],
  });
  res.json({
    items: submissions
      .filter((s) => s.project)
      .map((s) => ({
        id: s.id,
        repoUrl: s.repoUrl,
        demoUrl: s.demoUrl,
        message: s.message,
        status: s.status,
        feedback: s.feedback,
        updatedAt: s.updatedAt,
        project: projectCard(s.project!),
      })),
  });
});

router.get("/me/projects", requireAuth, async (req, res) => {
  const projects = await Project.findAll({ where: { ownerId: req.user!.id }, include: [{ model: User, as: "owner" }], order: [["createdAt", "DESC"]] });
  res.json({ items: projects.map((p) => projectCard(p)) });
});

router.get("/me/bookmarks", requireAuth, async (req, res) => {
  const bookmarks = await Bookmark.findAll({
    where: { userId: req.user!.id },
    include: [{ model: Project, as: "project", include: [{ model: User, as: "owner" }] }],
    order: [["createdAt", "DESC"]],
  });
  const projects = bookmarks.map((b) => b.project).filter((p): p is Project => Boolean(p));
  res.json({ items: await serializeCards(projects, req.user!.id) });
});

/* ───────────── Perfil público ───────────── */

router.get("/:username", optionalAuth, async (req, res) => {
  const username = String(req.params.username).toLowerCase();
  const user = await User.findOne({ where: { username, isVerified: true } });
  if (!user) throw notFound("Não encontramos esse perfil.");

  const [badges, wins, submissionsCount, comments, likesGiven, rankAbove] = await Promise.all([
    UserBadge.findAll({ where: { userId: user.id } }),
    Submission.findAll({
      where: { devId: user.id, status: "winner" },
      include: [{ model: Project, as: "project", include: [{ model: User, as: "owner" }] }],
      order: [["updatedAt", "DESC"]],
    }),
    Submission.count({ where: { devId: user.id } }),
    Comment.count({ where: { authorId: user.id, isDeleted: false } }),
    Like.count({ where: { userId: user.id } }),
    user.role === "dev" ? User.count({ where: { role: "dev", xp: { [Op.gt]: user.xp } } }) : Promise.resolve(null),
  ]);

  const earned = new Map(badges.map((b) => [b.badgeId, b.createdAt]));
  const audience = isOrg(user) ? "org" : "dev";
  const projects = isOrg(user)
    ? await Project.findAll({ where: { ownerId: user.id }, include: [{ model: User, as: "owner" }], order: [["createdAt", "DESC"]], limit: 24 })
    : [];

  res.json({
    user: profileUser(user),
    isMe: req.user?.id === user.id,
    stats: {
      wins: wins.length,
      submissions: submissionsCount,
      comments,
      likesGiven,
      projects: projects.length,
      rank: rankAbove === null ? null : rankAbove + 1,
    },
    badges: BADGES.filter((b) => b.audience === "all" || b.audience === audience).map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      icon: b.icon,
      earnedAt: earned.get(b.id) ?? null,
    })),
    portfolio: wins
      .filter((s) => s.project)
      .map((s) => ({ submissionId: s.id, repoUrl: s.repoUrl, demoUrl: s.demoUrl, feedback: s.feedback, project: projectCard(s.project!) })),
    projects: await serializeCards(projects, req.user?.id),
  });
});

export default router;
