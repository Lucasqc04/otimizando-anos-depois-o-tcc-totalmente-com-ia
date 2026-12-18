import { z } from "zod";

export const idParam = z.coerce.number().int().positive();

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use pelo menos 3 caracteres.")
  .max(24, "Use no máximo 24 caracteres.")
  .regex(/^[a-z0-9._-]+$/, "Use apenas letras, números, ponto, hífen ou sublinhado.");

export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.")
  .regex(/[A-Za-z]/, "Inclua pelo menos uma letra.")
  .regex(/[0-9]/, "Inclua pelo menos um número.");

export const emailSchema = z.string().trim().toLowerCase().email("Informe um e-mail válido.").max(160);

export const optionalUrl = z
  .union([z.literal(""), z.null(), z.string().trim().url("Informe um link completo, começando com https://").max(300)])
  .optional();

export const httpUrl = z
  .string()
  .trim()
  .url("Informe um link completo, começando com https://")
  .max(300)
  .refine((value) => /^https?:\/\//i.test(value), "O link precisa começar com http:// ou https://");
