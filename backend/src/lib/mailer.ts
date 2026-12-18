import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const transporter = env.smtpConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 465,
      secure: (env.SMTP_PORT ?? 465) === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

function layout(title: string, body: string) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f4f2ff;font-family:Arial,sans-serif;color:#1a1433">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
  <table width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px" cellpadding="0" cellspacing="0">
  <tr><td style="font-size:20px;font-weight:700;color:#5b2ee5;padding-bottom:16px">HastyDEV</td></tr>
  <tr><td style="font-size:22px;font-weight:700;padding-bottom:12px">${title}</td></tr>
  <tr><td style="font-size:15px;line-height:1.6;color:#4a4466">${body}</td></tr>
  </table></td></tr></table></body></html>`;
}

export function codeEmail(code: string, purpose: "verify_email" | "reset_password") {
  const title = purpose === "verify_email" ? "Confirme seu e-mail" : "Redefina sua senha";
  const intro =
    purpose === "verify_email"
      ? "Use o código abaixo para ativar sua conta na HastyDEV."
      : "Use o código abaixo para criar uma nova senha.";
  return {
    subject: `${code} é o seu código HastyDEV`,
    html: layout(
      title,
      `${intro}<div style="font-size:34px;letter-spacing:10px;font-weight:700;color:#1a1433;background:#fff6cc;border-radius:12px;padding:16px;text-align:center;margin:20px 0">${code}</div>O código vale por 15 minutos. Se você não pediu isso, ignore este e-mail.`,
    ),
    text: `${intro}\n\nCódigo: ${code}\n\nO código vale por 15 minutos.`,
  };
}

export async function sendMail(to: string, message: { subject: string; html: string; text: string }) {
  if (!transporter) {
    if (!env.isTest) console.info(`\n📬 [e-mail simulado] para ${to}\n   ${message.subject}\n`);
    return;
  }
  await transporter.sendMail({ from: env.MAIL_FROM, to, ...message });
}
