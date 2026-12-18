import { Notification } from "../db/models.js";

export type NotificationType =
  | "comment"
  | "reply"
  | "submission"
  | "winner"
  | "not_selected"
  | "like"
  | "level_up"
  | "badge"
  | "deadline";

export async function notify(input: {
  userId: number;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
  actorId?: number | null;
}) {
  if (input.actorId && input.actorId === input.userId) return;
  await Notification.create({
    userId: input.userId,
    type: input.type,
    title: input.title.slice(0, 200),
    body: input.body ? input.body.slice(0, 400) : null,
    link: input.link ?? null,
    actorId: input.actorId ?? null,
  });
}
