import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { env } from "../config/env.js";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, code?: string) => new HttpError(400, message, code);
export const unauthorized = (message = "Entre na sua conta para continuar.") => new HttpError(401, message, "UNAUTHORIZED");
export const forbidden = (message = "Você não tem permissão para fazer isso.") => new HttpError(403, message, "FORBIDDEN");
export const notFound = (message = "Não encontramos o que você procurou.") => new HttpError(404, message, "NOT_FOUND");
export const conflict = (message: string, code?: string) => new HttpError(409, message, code);

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_";
      fields[key] ??= issue.message;
    }
    res.status(400).json({ error: "Revise os campos destacados.", code: "VALIDATION", fields });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, code: err.code, ...err.extra });
    return;
  }

  if (err instanceof multer.MulterError) {
    const messages: Record<string, string> = {
      LIMIT_FILE_SIZE: "Arquivo grande demais. O limite é 10 MB por arquivo.",
      LIMIT_FILE_COUNT: "Envie no máximo 5 arquivos por vez.",
      LIMIT_UNEXPECTED_FILE: "Campo de arquivo inesperado.",
    };
    res.status(400).json({ error: messages[err.code] ?? "Não foi possível enviar o arquivo.", code: err.code });
    return;
  }

  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Corpo da requisição inválido.", code: "BAD_JSON" });
    return;
  }

  if (!env.isTest) console.error(err);
  res.status(500).json({ error: "Algo deu errado do nosso lado. Tente de novo em instantes.", code: "INTERNAL" });
};
