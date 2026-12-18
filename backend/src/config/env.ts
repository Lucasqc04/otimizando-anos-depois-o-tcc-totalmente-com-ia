import "dotenv/config";
import path from "node:path";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3333),
  JWT_SECRET: z.string().optional(),
  DB_DIALECT: z.enum(["sqlite", "mysql"]).default("sqlite"),
  DB_STORAGE: z.string().default("./data/hastydev.sqlite"),
  DB_HOST: z.string().optional(),
  DB_PORT: z.coerce.number().optional(),
  DB_USER: z.string().optional(),
  DB_PASSWORD: z.string().optional(),
  DB_DATABASE: z.string().optional(),
  WEB_ORIGIN: z.string().default("http://localhost:5173"),
  UPLOAD_DIR: z.string().default("./uploads"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default("HastyDEV <no-reply@hastydev.com>"),
  EXPOSE_DEV_CODES: z.enum(["true", "false"]).optional(),
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Variáveis de ambiente inválidas:", z.treeifyError(parsed.error));
  process.exit(1);
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === "production";

if (isProduction && (!raw.JWT_SECRET || raw.JWT_SECRET.length < 32)) {
  console.error("Defina JWT_SECRET com pelo menos 32 caracteres para rodar em produção.");
  process.exit(1);
}

const smtpConfigured = Boolean(raw.SMTP_HOST && raw.SMTP_USER && raw.SMTP_PASS);

export const env = {
  ...raw,
  isProduction,
  isTest: raw.NODE_ENV === "test",
  jwtSecret: raw.JWT_SECRET ?? "hastydev-dev-secret-nao-use-em-producao",
  uploadDir: path.resolve(raw.UPLOAD_DIR),
  webOrigins: raw.WEB_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean),
  smtpConfigured,
  /** Em desenvolvimento sem SMTP, devolvemos o código na resposta para o fluxo funcionar localmente. */
  exposeDevCodes:
    raw.EXPOSE_DEV_CODES === "true" || (raw.EXPOSE_DEV_CODES !== "false" && !isProduction && !smtpConfigured),
};
