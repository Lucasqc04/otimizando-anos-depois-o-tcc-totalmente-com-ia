import { differenceInCalendarDays, differenceInHours, format, formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("pt-BR");
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

export const formatBRL = (value: number) => brl.format(value);
export const formatNumber = (value: number) => num.format(value);
export const formatCompact = (value: number) => compact.format(value);

export const timeAgo = (date: string | Date) =>
  formatDistanceToNowStrict(new Date(date), { locale: ptBR, addSuffix: true });

export const formatDate = (date: string | Date, pattern = "d 'de' MMM 'de' yyyy") =>
  format(new Date(date), pattern, { locale: ptBR });

export function deadlineInfo(deadline: string | Date) {
  const date = new Date(deadline);
  const days = differenceInCalendarDays(date, new Date());
  const hours = differenceInHours(date, new Date());
  if (hours < 0) return { label: "Prazo encerrado", short: "Encerrado", urgent: false, past: true, days };
  if (hours < 24) return { label: `Termina em ${Math.max(hours, 1)}h`, short: `${Math.max(hours, 1)}h`, urgent: true, past: false, days };
  if (days <= 3) return { label: `Termina em ${days} ${days === 1 ? "dia" : "dias"}`, short: `${days}d`, urgent: true, past: false, days };
  return { label: `${days} dias restantes`, short: `${days}d`, urgent: false, past: false, days };
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const plural = (count: number, one: string, many: string) => `${formatNumber(count)} ${count === 1 ? one : many}`;

/** Mesma curva do servidor: o nível n começa em 25·(n−1)·n XP. */
export const xpForLevel = (level: number) => 25 * (level - 1) * level;

export function levelProgress(xp: number, level: number) {
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { current: Math.max(0, xp - start), needed: next - start };
}
