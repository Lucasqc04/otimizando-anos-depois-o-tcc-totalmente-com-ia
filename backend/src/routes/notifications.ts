import { Router } from "express";
import { Op } from "sequelize";
import { z } from "zod";
import { Notification, User } from "../db/models.js";
import { requireAuth } from "../lib/auth.js";
import { publicUser } from "../lib/serializers.js";
import { idParam } from "../lib/validate.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const { filter, limit } = z
    .object({ filter: z.enum(["all", "unread"]).default("all"), limit: z.coerce.number().int().min(1).max(100).default(30) })
    .parse(req.query);
  const where = { userId: req.user!.id, ...(filter === "unread" ? { readAt: { [Op.is]: null } } : {}) };
  const [items, unreadCount] = await Promise.all([
    Notification.findAll({ where, include: [{ model: User, as: "actor" }], order: [["createdAt", "DESC"]], limit }),
    Notification.count({ where: { userId: req.user!.id, readAt: { [Op.is]: null } } }),
  ]);
  res.json({
    unreadCount,
    items: items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
      read: n.readAt !== null,
      createdAt: n.createdAt,
      actor: n.actor ? publicUser(n.actor) : null,
    })),
  });
});

router.get("/unread-count", async (req, res) => {
  const unreadCount = await Notification.count({ where: { userId: req.user!.id, readAt: { [Op.is]: null } } });
  res.json({ unreadCount });
});

router.post("/read-all", async (req, res) => {
  await Notification.update({ readAt: new Date() }, { where: { userId: req.user!.id, readAt: { [Op.is]: null } } });
  res.json({ ok: true });
});

router.post("/:id/read", async (req, res) => {
  await Notification.update({ readAt: new Date() }, { where: { id: idParam.parse(req.params.id), userId: req.user!.id, readAt: { [Op.is]: null } } });
  res.json({ ok: true });
});

export default router;
