import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User, type Role } from "../db/models.js";
import { forbidden, unauthorized } from "./errors.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

export const COOKIE_NAME = "hd_session";
const SESSION_DAYS = 7;

interface TokenPayload {
  sub: string;
  tv: number;
}

export function signSession(user: User) {
  return jwt.sign({ sub: String(user.id), tv: user.tokenVersion } satisfies TokenPayload, env.jwtSecret, {
    expiresIn: `${SESSION_DAYS}d`,
  });
}

export function setSessionCookie(res: Response, user: User) {
  res.cookie(COOKIE_NAME, signSession(user), {
    httpOnly: true,
    sameSite: env.COOKIE_SAMESITE,
    secure: env.isProduction || env.COOKIE_SAMESITE === "none",
    maxAge: SESSION_DAYS * 86_400_000,
    path: "/",
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

function readToken(req: Request): string | null {
  const cookie = req.cookies?.[COOKIE_NAME];
  if (typeof cookie === "string" && cookie) return cookie;
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return null;
}

async function resolveUser(req: Request): Promise<User | null> {
  const token = readToken(req);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.jwtSecret) as unknown as TokenPayload;
    const user = await User.findByPk(Number(payload.sub));
    if (!user || user.tokenVersion !== payload.tv || !user.isVerified) return null;
    return user;
  } catch {
    return null;
  }
}

export const optionalAuth: RequestHandler = async (req, _res, next) => {
  req.user = (await resolveUser(req)) ?? undefined;
  next();
};

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const user = await resolveUser(req);
  if (!user) throw unauthorized("Sua sessão expirou. Entre novamente.");
  req.user = user;
  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role) && req.user.role !== "admin") {
      throw forbidden("Essa ação é exclusiva para " + roles.map((r) => (r === "dev" ? "devs" : r.toUpperCase() + "s")).join(" e ") + ".");
    }
    next();
  };

export const isOrg = (user: User | undefined) => user?.role === "mei" || user?.role === "ong";
