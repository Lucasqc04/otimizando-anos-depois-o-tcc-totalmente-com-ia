import fs from "node:fs";
import { Router, type Request } from "express";
import { Op, type Order, type WhereOptions } from "sequelize";
import { z } from "zod";
import { sequelize } from "../db/sequelize.js";
import { Bookmark, Comment, Like, Project, ProjectFile, Submission, User } from "../db/models.js";
import { optionalAuth, requireAuth, requireRole } from "../lib/auth.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { XP_RULES, awardXp, checkCountBadges, commentXpToday, emptyRewards } from "../lib/gamification.js";
import { notify } from "../lib/notify.js";
import { computedStatus, displayName, fileDTO, projectCard, publicUser } from "../lib/serializers.js";
import { cleanText, emptyToNull, normalizeTags } from "../lib/text.js";
import { decodeOriginalName, projectDir, projectFilesUpload, safeJoin } from "../lib/upload.js";
import { httpUrl, idParam, optionalUrl } from "../lib/validate.js";

const router = Router();
const MAX_FILES_PER_PROJECT = 10;

/* ───────────── Helpers ───────────── */

async function loadProject(id: unknown) {
  const project = await Project.findByPk(idParam.parse(id), {
    include: [{ model: User, as: "owner" }],
  });
  if (!project) throw notFound("Esse desafio não existe ou foi removido.");
  return project;
}

function assertOwner(req: Request, project: Project) {
  if (req.user?.id !== project.ownerId && req.user?.role !== "admin") {
    throw forbidden("Só quem publicou o desafio pode fazer isso.");
  }
}

async function flagsFor(userId: number | undefined, projectIds: number[]) {
  if (!userId || projectIds.length === 0) return { liked: new Set<number>(), bookmarked: new Set<number>(), submitted: new Set<number>() };
  const where = { userId, projectId: { [Op.in]: projectIds } };
  const [likes, bookmarks, submissions] = await Promise.all([
    Like.findAll({ where, attributes: ["projectId"] }),
    Bookmark.findAll({ where, attributes: ["projectId"] }),
    Submission.findAll({ where: { devId: userId, projectId: { [Op.in]: projectIds } }, attributes: ["projectId"] }),
  ]);
  return {
    liked: new Set(likes.map((l) => l.projectId)),
    bookmarked: new Set(bookmarks.map((b) => b.projectId)),
    submitted: new Set(submissions.map((s) => s.projectId)),
  };
}

export async function serializeCards(projects: Project[], userId?: number) {
  const flags = await flagsFor(userId, projects.map((p) => p.id));
  return projects.map((p) =>
    projectCard(p, { liked: flags.liked.has(p.id), bookmarked: flags.bookmarked.has(p.id), submitted: flags.submitted.has(p.id) }),
  );
}

/* ───────────── Listagem com busca, filtros, ordenação e paginação ───────────── */

const listSchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().max(40).optional(),
  tech: z.string().trim().max(40).optional(),
  type: z.enum(["paid", "volunteer"]).optional(),
  status: z.enum(["open", "reviewing", "closed", "active"]).optional(),
  difficulty: z.enum(["iniciante", "intermediario", "avancado"]).optional(),
  orgType: z.enum(["mei", "ong"]).optional(),
  owner: z.string().trim().max(32).optional(),
  sort: z.enum(["recent", "deadline", "reward", "popular"]).default("recent"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

const likeEscape = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

router.get("/", optionalAuth, async (req, res) => {
  const query = listSchema.parse(req.query);
  const now = new Date();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- colunas JSON-em-texto aceitam LIKE
  const and: WhereOptions<any>[] = [];

  if (query.q) {
    const term = `%${likeEscape(query.q)}%`;
    and.push({
      [Op.or]: [
        { title: { [Op.like]: term } },
        { summary: { [Op.like]: term } },
        { description: { [Op.like]: term } },
        { technologies: { [Op.like]: term } },
        { categories: { [Op.like]: term } },
      ],
    });
  }
  if (query.category) and.push({ categories: { [Op.like]: `%"${likeEscape(query.category)}"%` } });
  if (query.tech) and.push({ technologies: { [Op.like]: `%"${likeEscape(query.tech)}"%` } });
  if (query.type) and.push({ isPaid: query.type === "paid" });
  if (query.difficulty) and.push({ difficulty: query.difficulty });
  if (query.status === "open") and.push({ status: "open", deadline: { [Op.gte]: now } });
  if (query.status === "reviewing") and.push({ status: "open", deadline: { [Op.lt]: now } });
  if (query.status === "active") and.push({ status: "open" });
  if (query.status === "closed") and.push({ status: "closed" });

  const ownerWhere: WhereOptions<User> = {};
  if (query.orgType) Object.assign(ownerWhere, { role: query.orgType });
  if (query.owner) Object.assign(ownerWhere, { username: query.owner.toLowerCase() });

  const order: Order = {
    recent: [["createdAt", "DESC"]] as Order,
    deadline: [["status", "DESC"], ["deadline", "ASC"]] as Order,
    reward: [["isPaid", "DESC"], ["reward", "DESC"], ["createdAt", "DESC"]] as Order,
    popular: [[sequelize.literal("(likesCount * 2 + commentsCount + submissionsCount * 3)"), "DESC"], ["createdAt", "DESC"]] as Order,
  }[query.sort];

  const { rows, count } = await Project.findAndCountAll({
    where: { [Op.and]: and } as WhereOptions<Project>,
    include: [{ model: User, as: "owner", where: ownerWhere, required: Object.keys(ownerWhere).length > 0 }],
    order,
    limit: query.pageSize,
    offset: (query.page - 1) * query.pageSize,
    distinct: true,
  });

  res.json({
    items: await serializeCards(rows, req.user?.id),
    total: count,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(count / query.pageSize)),
  });
});

/** Categorias e tecnologias existentes, usadas nos filtros e nas sugestões do formulário. */
router.get("/meta", async (_req, res) => {
  const projects = await Project.findAll({ attributes: ["categories", "technologies"] });
  const tally = (lists: string[][]) => {
    const counts = new Map<string, number>();
    lists.flat().forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
  };
  res.json({
    categories: tally(projects.map((p) => p.categories)),
    technologies: tally(projects.map((p) => p.technologies)),
  });
});

/* ───────────── Detalhe ───────────── */

router.get("/:id", optionalAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  await project.increment("views", { silent: true });

  const [files, flags, mySubmission, winner] = await Promise.all([
    ProjectFile.findAll({ where: { projectId: project.id }, order: [["createdAt", "ASC"]] }),
    flagsFor(req.user?.id, [project.id]),
    req.user ? Submission.findOne({ where: { projectId: project.id, devId: req.user.id } }) : null,
    project.winnerSubmissionId
      ? Submission.findByPk(project.winnerSubmissionId, { include: [{ model: User, as: "dev" }] })
      : null,
  ]);

  const isOwner = req.user?.id === project.ownerId || req.user?.role === "admin";
  res.json({
    ...projectCard(project, { liked: flags.liked.has(project.id), bookmarked: flags.bookmarked.has(project.id), submitted: Boolean(mySubmission) }),
    views: project.views + 1,
    description: project.description,
    companyInfo: project.companyInfo,
    closedAt: project.closedAt,
    files: files.map(fileDTO),
    isOwner,
    canSubmit: req.user?.role === "dev" && computedStatus(project) === "open",
    mySubmission: mySubmission
      ? { id: mySubmission.id, repoUrl: mySubmission.repoUrl, demoUrl: mySubmission.demoUrl, message: mySubmission.message, status: mySubmission.status, feedback: mySubmission.feedback, updatedAt: mySubmission.updatedAt }
      : null,
    winner:
      winner && winner.dev
        ? { submissionId: winner.id, repoUrl: winner.repoUrl, demoUrl: winner.demoUrl, feedback: winner.feedback, dev: publicUser(winner.dev) }
        : null,
  });
});

/* ───────────── Criar / editar / remover ───────────── */

const projectSchema = z
  .object({
    title: z.string().trim().min(8, "Use pelo menos 8 caracteres no título.").max(120, "Use no máximo 120 caracteres."),
    summary: z.string().trim().min(20, "Resuma o desafio em pelo menos 20 caracteres.").max(240, "Use no máximo 240 caracteres."),
    description: z.string().trim().min(60, "Descreva o desafio com pelo menos 60 caracteres.").max(8000),
    companyInfo: z.string().trim().max(2000).optional().nullable(),
    categories: z.array(z.string()).min(1, "Escolha pelo menos uma categoria.").max(6),
    technologies: z.array(z.string()).min(1, "Informe pelo menos uma tecnologia.").max(10),
    isPaid: z.boolean(),
    reward: z.coerce.number().min(0).max(1_000_000).optional().nullable(),
    difficulty: z.enum(["iniciante", "intermediario", "avancado"]),
    deadline: z.coerce.date({ message: "Informe uma data válida." }),
  })
  .refine((d) => !d.isPaid || (d.reward && d.reward >= 50), {
    path: ["reward"],
    message: "Desafios pagos precisam de recompensa de pelo menos R$ 50.",
  });

function sanitizeProject(data: z.infer<typeof projectSchema>) {
  return {
    title: cleanText(data.title),
    summary: cleanText(data.summary),
    description: cleanText(data.description),
    companyInfo: emptyToNull(data.companyInfo ? cleanText(data.companyInfo) : data.companyInfo) ?? null,
    categories: normalizeTags(data.categories, 6),
    technologies: normalizeTags(data.technologies, 10),
    isPaid: data.isPaid,
    reward: data.isPaid ? Math.round((data.reward ?? 0) * 100) / 100 : null,
    difficulty: data.difficulty,
    deadline: data.deadline,
  };
}

router.post("/", requireAuth, requireRole("mei", "ong"), async (req, res) => {
  const data = projectSchema.parse(req.body);
  const minDeadline = Date.now() + 2 * 86_400_000;
  if (data.deadline.getTime() < minDeadline) throw badRequest("O prazo precisa ser de pelo menos 2 dias a partir de hoje.", "DEADLINE");

  const project = await Project.create({ ...sanitizeProject(data), ownerId: req.user!.id });
  const rewards = emptyRewards();
  await awardXp(req.user!.id, XP_RULES.publishProject, "publish", `Publicou "${project.title}"`, rewards, project.id);
  await checkCountBadges(req.user!.id, rewards);
  res.status(201).json({ id: project.id, rewards });
});

router.patch("/:id", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  assertOwner(req, project);
  if (project.status === "closed") throw badRequest("Desafios encerrados não podem ser editados.");
  const data = projectSchema.parse(req.body);
  await project.update(sanitizeProject(data));
  res.json({ id: project.id });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  assertOwner(req, project);
  if (project.status === "closed" && req.user!.role !== "admin") {
    throw badRequest("Desafios com vencedor fazem parte do portfólio de quem venceu e não podem ser removidos.");
  }
  await project.destroy();
  fs.rmSync(projectDir(project.id), { recursive: true, force: true });
  res.json({ ok: true });
});

/* ───────────── Arquivos ───────────── */

router.post("/:id/files", requireAuth, async (req, res, next) => {
  const project = await loadProject(req.params.id);
  assertOwner(req, project);
  const existing = await ProjectFile.count({ where: { projectId: project.id } });
  if (existing >= MAX_FILES_PER_PROJECT) throw badRequest(`Cada desafio aceita até ${MAX_FILES_PER_PROJECT} arquivos.`);

  projectFilesUpload.array("files", 5)(req, res, async (err: unknown) => {
    try {
      if (err) throw err;
      const uploaded = (req.files as Express.Multer.File[] | undefined) ?? [];
      if (uploaded.length === 0) throw badRequest("Selecione pelo menos um arquivo.");
      const room = MAX_FILES_PER_PROJECT - existing;
      const accepted = uploaded.slice(0, room);
      uploaded.slice(room).forEach((file) => fs.rmSync(file.path, { force: true }));
      const files = await ProjectFile.bulkCreate(
        accepted.map((file) => ({
          projectId: project.id,
          originalName: decodeOriginalName(file.originalname),
          storedName: file.filename,
          mimeType: file.mimetype,
          size: file.size,
        })),
      );
      res.status(201).json({ files: files.map(fileDTO) });
    } catch (error) {
      next(error);
    }
  });
});

router.get("/:id/files/:fileId", requireAuth, async (req, res) => {
  const file = await ProjectFile.findOne({ where: { id: idParam.parse(req.params.fileId), projectId: idParam.parse(req.params.id) } });
  if (!file) throw notFound("Arquivo não encontrado.");
  const fullPath = safeJoin(projectDir(file.projectId), file.storedName);
  if (!fs.existsSync(fullPath)) throw notFound("Arquivo não encontrado.");
  res.download(fullPath, file.originalName);
});

router.delete("/:id/files/:fileId", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  assertOwner(req, project);
  const file = await ProjectFile.findOne({ where: { id: idParam.parse(req.params.fileId), projectId: project.id } });
  if (!file) throw notFound("Arquivo não encontrado.");
  fs.rmSync(safeJoin(projectDir(project.id), file.storedName), { force: true });
  await file.destroy();
  res.json({ ok: true });
});

/* ───────────── Curtidas e salvos ───────────── */

router.post("/:id/like", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  const [, created] = await Like.findOrCreate({ where: { userId: req.user!.id, projectId: project.id } });
  if (created) {
    await project.increment("likesCount", { silent: true });
    if (project.ownerId !== req.user!.id) {
      await awardXp(project.ownerId, XP_RULES.likeReceived, "like", `Curtida em "${project.title}"`);
      await notify({
        userId: project.ownerId,
        actorId: req.user!.id,
        type: "like",
        title: `${displayName(req.user!)} curtiu "${project.title}"`,
        link: `/desafios/${project.id}`,
      });
      await checkCountBadges(project.ownerId, emptyRewards());
    }
  }
  await project.reload();
  res.json({ liked: true, likesCount: project.likesCount });
});

router.delete("/:id/like", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  const removed = await Like.destroy({ where: { userId: req.user!.id, projectId: project.id } });
  if (removed > 0 && project.likesCount > 0) await project.decrement("likesCount", { silent: true });
  await project.reload();
  res.json({ liked: false, likesCount: project.likesCount });
});

router.post("/:id/bookmark", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  await Bookmark.findOrCreate({ where: { userId: req.user!.id, projectId: project.id } });
  res.json({ bookmarked: true });
});

router.delete("/:id/bookmark", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  await Bookmark.destroy({ where: { userId: req.user!.id, projectId: project.id } });
  res.json({ bookmarked: false });
});

/* ───────────── Comentários (com respostas) ───────────── */

function commentDTO(comment: Comment, viewerId: number | undefined, projectOwnerId: number) {
  return {
    id: comment.id,
    parentId: comment.parentId,
    content: comment.isDeleted ? null : comment.content,
    isDeleted: comment.isDeleted,
    createdAt: comment.createdAt,
    author: comment.author && !comment.isDeleted ? publicUser(comment.author) : null,
    isProjectOwner: comment.author?.id === projectOwnerId,
    canDelete: !comment.isDeleted && (viewerId === comment.authorId || viewerId === projectOwnerId),
  };
}

router.get("/:id/comments", optionalAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  const comments = await Comment.findAll({
    where: { projectId: project.id },
    include: [{ model: User, as: "author" }],
    order: [["createdAt", "ASC"]],
  });
  const viewerId = req.user?.id;
  const roots = comments.filter((c) => c.parentId === null);
  const thread = roots
    .map((root) => ({
      ...commentDTO(root, viewerId, project.ownerId),
      replies: comments.filter((c) => c.parentId === root.id).map((c) => commentDTO(c, viewerId, project.ownerId)),
    }))
    // Esconde comentários removidos que não têm respostas.
    .filter((c) => !c.isDeleted || c.replies.length > 0)
    .reverse();
  res.json({ items: thread, total: comments.filter((c) => !c.isDeleted).length });
});

router.post("/:id/comments", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  const { content, parentId } = z
    .object({
      content: z.string().trim().min(2, "Escreva um comentário.").max(2000, "Use no máximo 2000 caracteres."),
      parentId: z.coerce.number().int().positive().optional().nullable(),
    })
    .parse(req.body);

  let parent: Comment | null = null;
  if (parentId) {
    parent = await Comment.findOne({ where: { id: parentId, projectId: project.id } });
    if (!parent) throw badRequest("O comentário que você quer responder não existe mais.");
    if (parent.parentId) parent = await Comment.findByPk(parent.parentId); // mantém dois níveis
  }

  const comment = await Comment.create({
    projectId: project.id,
    authorId: req.user!.id,
    parentId: parent?.id ?? null,
    content: cleanText(content),
  });
  await project.increment("commentsCount", { silent: true });

  const rewards = emptyRewards();
  if ((await commentXpToday(req.user!.id)) < XP_RULES.commentDailyCap) {
    await awardXp(req.user!.id, XP_RULES.comment, "comment", `Comentou em "${project.title}"`, rewards, project.id);
  }
  await checkCountBadges(req.user!.id, rewards);

  const actorName = displayName(req.user!);
  const link = `/desafios/${project.id}#comentarios`;
  if (parent && parent.authorId !== req.user!.id) {
    await notify({ userId: parent.authorId, actorId: req.user!.id, type: "reply", title: `${actorName} respondeu seu comentário`, body: comment.content, link });
  }
  if (project.ownerId !== parent?.authorId) {
    await notify({ userId: project.ownerId, actorId: req.user!.id, type: "comment", title: `${actorName} comentou em "${project.title}"`, body: comment.content, link });
  }

  await comment.reload({ include: [{ model: User, as: "author" }] });
  res.status(201).json({ comment: commentDTO(comment, req.user!.id, project.ownerId), rewards });
});

/* ───────────── Soluções ───────────── */

function submissionDTO(submission: Submission) {
  return {
    id: submission.id,
    repoUrl: submission.repoUrl,
    demoUrl: submission.demoUrl,
    message: submission.message,
    status: submission.status,
    feedback: submission.feedback,
    createdAt: submission.createdAt,
    updatedAt: submission.updatedAt,
    dev: submission.dev ? publicUser(submission.dev) : null,
  };
}

router.get("/:id/submissions", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  const isOwner = req.user!.id === project.ownerId || req.user!.role === "admin";
  const where = isOwner
    ? { projectId: project.id }
    : { projectId: project.id, [Op.or]: [{ devId: req.user!.id }, { status: "winner" }] };
  const submissions = await Submission.findAll({
    where,
    include: [{ model: User, as: "dev" }],
    order: [["status", "DESC"], ["createdAt", "ASC"]],
  });
  res.json({ items: submissions.map(submissionDTO), total: project.submissionsCount, isOwner });
});

const submissionSchema = z.object({
  repoUrl: httpUrl,
  demoUrl: optionalUrl,
  message: z.string().trim().min(20, "Conte em pelo menos 20 caracteres o que você entregou.").max(3000),
});

router.post("/:id/submissions", requireAuth, requireRole("dev"), async (req, res) => {
  const project = await loadProject(req.params.id);
  if (computedStatus(project) !== "open") throw badRequest("Esse desafio não está mais recebendo soluções.", "CLOSED");
  const data = submissionSchema.parse(req.body);

  const existing = await Submission.findOne({ where: { projectId: project.id, devId: req.user!.id } });
  const payload = { repoUrl: data.repoUrl, demoUrl: emptyToNull(data.demoUrl ?? null) ?? null, message: cleanText(data.message) };
  const rewards = emptyRewards();

  if (existing) {
    await existing.update(payload);
    res.json({ submission: submissionDTO(existing), updated: true, rewards });
    return;
  }

  const submission = await Submission.create({ ...payload, projectId: project.id, devId: req.user!.id });
  await project.increment("submissionsCount", { silent: true });
  await awardXp(req.user!.id, XP_RULES.submitSolution, "submission", `Enviou solução para "${project.title}"`, rewards, project.id);
  await checkCountBadges(req.user!.id, rewards);
  await notify({
    userId: project.ownerId,
    actorId: req.user!.id,
    type: "submission",
    title: `Nova solução de ${displayName(req.user!)} em "${project.title}"`,
    body: payload.message,
    link: `/desafios/${project.id}#solucoes`,
  });
  res.status(201).json({ submission: submissionDTO(submission), updated: false, rewards });
});

router.delete("/:id/submissions/mine", requireAuth, requireRole("dev"), async (req, res) => {
  const project = await loadProject(req.params.id);
  if (project.status === "closed") throw badRequest("O desafio já foi encerrado.");
  const removed = await Submission.destroy({ where: { projectId: project.id, devId: req.user!.id } });
  if (removed > 0 && project.submissionsCount > 0) await project.decrement("submissionsCount", { silent: true });
  res.json({ ok: true });
});

router.post("/:id/winner", requireAuth, async (req, res) => {
  const project = await loadProject(req.params.id);
  assertOwner(req, project);
  if (project.status === "closed") throw conflict("Esse desafio já tem um vencedor.");
  const { submissionId, feedback } = z
    .object({ submissionId: z.coerce.number().int().positive(), feedback: z.string().trim().max(1000).optional() })
    .parse(req.body);

  const winner = await Submission.findOne({ where: { id: submissionId, projectId: project.id }, include: [{ model: User, as: "dev" }] });
  if (!winner) throw notFound("Essa solução não pertence a este desafio.");

  await sequelize.transaction(async (transaction) => {
    await Submission.update({ status: "not_selected" }, { where: { projectId: project.id, id: { [Op.ne]: winner.id } }, transaction });
    winner.status = "winner";
    winner.feedback = feedback ? cleanText(feedback) : null;
    await winner.save({ transaction });
    project.status = "closed";
    project.winnerSubmissionId = winner.id;
    project.closedAt = new Date();
    await project.save({ transaction });
  });

  const winXp = XP_RULES.win[project.difficulty] ?? XP_RULES.win.intermediario;
  await awardXp(winner.devId, winXp, "win", `Venceu "${project.title}"`, emptyRewards(), project.id);
  await checkCountBadges(winner.devId, emptyRewards());
  await notify({
    userId: winner.devId,
    actorId: req.user!.id,
    type: "winner",
    title: `Sua solução venceu "${project.title}"! +${winXp} XP`,
    body: winner.feedback ?? "Parabéns! O desafio já aparece no seu portfólio.",
    link: `/desafios/${project.id}`,
  });

  const others = await Submission.findAll({ where: { projectId: project.id, status: "not_selected" }, attributes: ["devId"] });
  await Promise.all(
    others.map((s) =>
      notify({
        userId: s.devId,
        actorId: req.user!.id,
        type: "not_selected",
        title: `"${project.title}" foi encerrado`,
        body: "Outra solução foi escolhida desta vez. Obrigado por participar, seu XP de envio continua com você.",
        link: `/desafios/${project.id}`,
      }),
    ),
  );

  const rewards = emptyRewards();
  await awardXp(req.user!.id, XP_RULES.chooseWinner, "choose_winner", `Escolheu o vencedor de "${project.title}"`, rewards, project.id);
  await checkCountBadges(req.user!.id, rewards);
  res.json({ ok: true, rewards });
});

export default router;
