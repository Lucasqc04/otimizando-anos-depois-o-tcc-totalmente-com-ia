import crypto from "node:crypto";
import { Op } from "sequelize";
import { VerificationCode, type CodePurpose, type User } from "../db/models.js";
import { codeEmail, sendMail } from "./mailer.js";
import { env } from "../config/env.js";
import { HttpError, badRequest } from "./errors.js";

const CODE_TTL_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_MS = 45 * 1000;
const MAX_ATTEMPTS = 5;

const hash = (code: string) => crypto.createHash("sha256").update(code).digest("hex");

/** Gera, guarda (com hash) e envia um código de 6 dígitos. Retorna o código só quando o modo dev permite. */
export async function issueCode(user: User, purpose: CodePurpose): Promise<string | undefined> {
  const latest = await VerificationCode.findOne({
    where: { userId: user.id, purpose },
    order: [["createdAt", "DESC"]],
  });
  if (latest && Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - latest.createdAt.getTime())) / 1000);
    throw new HttpError(429, `Aguarde ${wait}s para pedir um novo código.`, "CODE_COOLDOWN", { retryAfter: wait });
  }

  await VerificationCode.update(
    { usedAt: new Date() },
    { where: { userId: user.id, purpose, usedAt: { [Op.is]: null } } },
  );

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  await VerificationCode.create({
    userId: user.id,
    purpose,
    codeHash: hash(code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  });

  await sendMail(user.email, codeEmail(code, purpose));
  if (!env.smtpConfigured && !env.isTest) console.info(`   código para ${user.email}: ${code}\n`);
  return env.exposeDevCodes ? code : undefined;
}

/** Confere o código e o marca como usado. Erros genéricos para não vazar informação. */
export async function consumeCode(user: User, purpose: CodePurpose, code: string) {
  const record = await VerificationCode.findOne({
    where: { userId: user.id, purpose, usedAt: { [Op.is]: null } },
    order: [["createdAt", "DESC"]],
  });

  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw badRequest("Código expirado. Peça um novo código.", "CODE_EXPIRED");
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    throw badRequest("Muitas tentativas. Peça um novo código.", "CODE_LOCKED");
  }

  const expected = Buffer.from(record.codeHash, "hex");
  const received = Buffer.from(hash(code.trim()), "hex");
  if (!crypto.timingSafeEqual(expected, received)) {
    await record.increment("attempts");
    throw badRequest("Código incorreto. Confira e tente de novo.", "CODE_INVALID");
  }

  record.usedAt = new Date();
  await record.save();
}
