import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { env } from "../config/env.js";
import { badRequest } from "./errors.js";

export const AVATAR_DIR = path.join(env.uploadDir, "avatars");
export const PROJECT_FILES_DIR = path.join(env.uploadDir, "projects");
fs.mkdirSync(AVATAR_DIR, { recursive: true });
fs.mkdirSync(PROJECT_FILES_DIR, { recursive: true });

const MB = 1024 * 1024;

export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * MB, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpe?g|webp|gif|avif)$/.test(file.mimetype)) cb(null, true);
    else cb(badRequest("Envie uma imagem PNG, JPG, WEBP, GIF ou AVIF."));
  },
});

const ALLOWED_EXT = new Set([
  ".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".zip", ".txt", ".md", ".csv",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".fig", ".json",
]);

export function projectDir(projectId: number) {
  return path.join(PROJECT_FILES_DIR, String(projectId));
}

/** Nome guardado no disco: aleatório + extensão permitida. O nome original fica só no banco. */
export const projectFilesUpload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      const dir = projectDir(Number(req.params.id));
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 10 * MB, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_EXT.has(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(badRequest(`Tipo de arquivo não aceito: ${file.originalname}`));
  },
});

/** Resolve um caminho garantindo que ele fica dentro da pasta base (evita path traversal). */
export function safeJoin(base: string, name: string) {
  const resolved = path.resolve(base, name);
  if (!resolved.startsWith(path.resolve(base) + path.sep)) throw badRequest("Caminho de arquivo inválido.");
  return resolved;
}

export function decodeOriginalName(name: string) {
  // multer entrega nomes em latin1; convertemos para manter acentos.
  try {
    return Buffer.from(name, "latin1").toString("utf8").slice(0, 200);
  } catch {
    return name.slice(0, 200);
  }
}
