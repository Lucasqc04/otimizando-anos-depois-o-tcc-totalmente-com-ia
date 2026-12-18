import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { Op } from "sequelize";
import { z } from "zod";
import { User } from "../db/models.js";
import { clearSessionCookie, optionalAuth, requireAuth, setSessionCookie } from "../lib/auth.js";
import { consumeCode, issueCode } from "../lib/codes.js";
import { HttpError, badRequest, conflict } from "../lib/errors.js";
import { registerDailyActivity } from "../lib/gamification.js";
import { selfUser } from "../lib/serializers.js";
import { emailSchema, passwordSchema, usernameSchema } from "../lib/validate.js";
import { env } from "../config/env.js";

const router = Router();

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const BCRYPT_ROUNDS = env.isTest ? 4 : 11;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProduction ? 30 : 500,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.", code: "RATE_LIMIT" },
});

const registerSchema = z
  .object({
    firstName: z.string().trim().min(2, "Informe seu nome.").max(60),
    lastName: z.string().trim().min(2, "Informe seu sobrenome.").max(60),
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    role: z.enum(["dev", "mei", "ong"], { message: "Escolha como você vai usar a HastyDEV." }),
    orgName: z.string().trim().max(120).optional(),
    acceptTerms: z.literal(true, { message: "Aceite os termos para continuar." }),
  })
  .refine((data) => data.role === "dev" || (data.orgName && data.orgName.length >= 2), {
    path: ["orgName"],
    message: "Informe o nome do negócio ou da organização.",
  });

router.post("/register", authLimiter, async (req, res) => {
  const data = registerSchema.parse(req.body);

  const existing = await User.findOne({
    where: { [Op.or]: [{ email: data.email }, { username: data.username }] },
  });
  if (existing?.email === data.email) {
    if (!existing.isVerified) {
      throw conflict("Esse e-mail já foi cadastrado, mas ainda não foi confirmado.", "EMAIL_NOT_VERIFIED");
    }
    throw conflict("Esse e-mail já tem uma conta. Entre ou recupere sua senha.", "EMAIL_TAKEN");
  }
  if (existing) throw new HttpError(409, "Esse nome de usuário já está em uso.", "USERNAME_TAKEN", { fields: { username: "Esse nome de usuário já está em uso." } });

  const user = await User.create({
    firstName: data.firstName,
    lastName: data.lastName,
    username: data.username,
    email: data.email,
    passwordHash: await bcrypt.hash(data.password, BCRYPT_ROUNDS),
    role: data.role,
    orgName: data.role === "dev" ? null : data.orgName ?? null,
  });

  const devCode = await issueCode(user, "verify_email");
  res.status(201).json({ email: user.email, needsVerification: true, devCode });
});

router.post("/verify-email", authLimiter, async (req, res) => {
  const { email, code } = z.object({ email: emailSchema, code: z.string().trim().length(6, "O código tem 6 dígitos.") }).parse(req.body);
  const user = await User.findOne({ where: { email } });
  if (!user) throw badRequest("Código incorreto. Confira e tente de novo.", "CODE_INVALID");
  if (user.isVerified) throw badRequest("Esse e-mail já foi confirmado. Você já pode entrar.", "ALREADY_VERIFIED");

  await consumeCode(user, "verify_email", code);
  user.isVerified = true;
  await user.save();

  const rewards = await registerDailyActivity(user);
  setSessionCookie(res, user);
  res.json({ user: selfUser(user), rewards });
});

router.post("/resend-verification", authLimiter, async (req, res) => {
  const { email } = z.object({ email: emailSchema }).parse(req.body);
  const user = await User.findOne({ where: { email } });
  // Resposta igual com ou sem conta, para não revelar quem está cadastrado.
  if (!user || user.isVerified) {
    res.json({ ok: true });
    return;
  }
  const devCode = await issueCode(user, "verify_email");
  res.json({ ok: true, devCode });
});

router.post("/login", authLimiter, async (req, res) => {
  const { identifier, password } = z
    .object({
      identifier: z.string().trim().toLowerCase().min(1, "Informe seu e-mail ou usuário."),
      password: z.string().min(1, "Informe sua senha."),
    })
    .parse(req.body);

  const user = await User.findOne({ where: { [Op.or]: [{ email: identifier }, { username: identifier }] } });
  const invalid = () => new HttpError(401, "E-mail, usuário ou senha incorretos.", "INVALID_CREDENTIALS");

  if (!user) {
    await bcrypt.compare(password, "$2a$11$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva"); // tempo constante
    throw invalid();
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    const minutes = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
    throw new HttpError(423, `Conta bloqueada por segurança. Tente de novo em ${minutes} min ou redefina sua senha.`, "LOCKED");
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    user.loginAttempts += 1;
    if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60000);
      user.loginAttempts = 0;
    }
    await user.save();
    throw invalid();
  }

  if (!user.isVerified) {
    throw new HttpError(403, "Confirme seu e-mail para entrar.", "EMAIL_NOT_VERIFIED", { email: user.email });
  }

  user.loginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  const rewards = await registerDailyActivity(user);
  setSessionCookie(res, user);
  res.json({ user: selfUser(user), rewards });
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.post("/logout-all", requireAuth, async (req, res) => {
  const user = req.user!;
  user.tokenVersion += 1;
  await user.save();
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = req.user!;
  const rewards = await registerDailyActivity(user);
  res.json({ user: selfUser(user), rewards });
});

/** Igual a /me, mas responde 200 com user: null para visitantes (evita erro 401 a cada carregamento). */
router.get("/session", optionalAuth, async (req, res) => {
  if (!req.user) {
    res.json({ user: null, rewards: { xp: 0, levelUp: null, badges: [] } });
    return;
  }
  const rewards = await registerDailyActivity(req.user);
  res.json({ user: selfUser(req.user), rewards });
});

router.post("/forgot-password", authLimiter, async (req, res) => {
  const { email } = z.object({ email: emailSchema }).parse(req.body);
  const user = await User.findOne({ where: { email } });
  let devCode: string | undefined;
  if (user) {
    try {
      devCode = await issueCode(user, "reset_password");
    } catch (error) {
      // Durante o intervalo de reenvio respondemos igual, para não revelar se o e-mail existe.
      if (!(error instanceof HttpError && error.code === "CODE_COOLDOWN")) throw error;
    }
  }
  res.json({ ok: true, devCode });
});

router.post("/reset-password", authLimiter, async (req, res) => {
  const { email, code, password } = z
    .object({ email: emailSchema, code: z.string().trim().length(6, "O código tem 6 dígitos."), password: passwordSchema })
    .parse(req.body);
  const user = await User.findOne({ where: { email } });
  if (!user) throw badRequest("Código incorreto. Confira e tente de novo.", "CODE_INVALID");

  await consumeCode(user, "reset_password", code);
  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.tokenVersion += 1;
  user.loginAttempts = 0;
  user.lockUntil = null;
  user.isVerified = true; // quem recebeu o código no e-mail comprovou que é dono dele
  await user.save();
  res.json({ ok: true });
});

router.put("/password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = z
    .object({ currentPassword: z.string().min(1, "Informe a senha atual."), newPassword: passwordSchema })
    .parse(req.body);
  const user = req.user!;
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new HttpError(400, "A senha atual está incorreta.", "WRONG_PASSWORD", { fields: { currentPassword: "A senha atual está incorreta." } });
  }
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.tokenVersion += 1;
  await user.save();
  setSessionCookie(res, user); // mantém esta sessão e encerra as outras
  res.json({ ok: true });
});

export default router;
