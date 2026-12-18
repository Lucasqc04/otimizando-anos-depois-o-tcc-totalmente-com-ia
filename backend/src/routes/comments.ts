import { Router } from "express";
import { Comment, Project } from "../db/models.js";
import { requireAuth } from "../lib/auth.js";
import { forbidden, notFound } from "../lib/errors.js";
import { idParam } from "../lib/validate.js";

const router = Router();

/** Remove um comentário. Quem pode: o autor, quem publicou o desafio ou admin. */
router.delete("/:id", requireAuth, async (req, res) => {
  const comment = await Comment.findByPk(idParam.parse(req.params.id));
  if (!comment || comment.isDeleted) throw notFound("Esse comentário não existe mais.");
  const project = await Project.findByPk(comment.projectId);
  const user = req.user!;
  if (comment.authorId !== user.id && project?.ownerId !== user.id && user.role !== "admin") {
    throw forbidden("Você só pode remover seus próprios comentários.");
  }

  const replies = await Comment.count({ where: { parentId: comment.id, isDeleted: false } });
  if (replies > 0) {
    comment.isDeleted = true;
    comment.content = "";
    await comment.save();
  } else {
    await comment.destroy();
  }
  if (project && project.commentsCount > 0) await project.decrement("commentsCount", { silent: true });
  res.json({ ok: true });
});

export default router;
