import { env } from "./config/env.js";
import { syncDatabase } from "./db/models.js";
import { createApp } from "./app.js";
import { seedIfEmpty } from "./seed.js";

async function main() {
  await syncDatabase();
  if (!env.isProduction) await seedIfEmpty();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.info(`\n⚡ HastyDEV API rodando em http://localhost:${env.PORT}`);
    console.info(`   banco: ${env.DB_DIALECT}${env.DB_DIALECT === "sqlite" ? ` (${env.DB_STORAGE})` : ""}`);
    if (!env.smtpConfigured) console.info("   e-mail: simulado no terminal (configure SMTP_* para enviar de verdade)");
  });
}

main().catch((error) => {
  console.error("Falha ao iniciar a API:", error);
  process.exit(1);
});
