import fs from "node:fs";
import path from "node:path";
import { Sequelize } from "sequelize";
import { env } from "../config/env.js";

function createSequelize() {
  if (env.DB_DIALECT === "mysql") {
    if (!env.DB_DATABASE || !env.DB_USER || !env.DB_HOST) {
      throw new Error("Defina DB_HOST, DB_USER e DB_DATABASE para usar MySQL.");
    }
    return new Sequelize(env.DB_DATABASE, env.DB_USER, env.DB_PASSWORD ?? "", {
      host: env.DB_HOST,
      port: env.DB_PORT ?? 3306,
      dialect: "mysql",
      logging: false,
      define: { charset: "utf8mb4", collate: "utf8mb4_unicode_ci" },
    });
  }

  const storage = env.DB_STORAGE;
  if (storage !== ":memory:") {
    fs.mkdirSync(path.dirname(path.resolve(storage)), { recursive: true });
  }
  return new Sequelize({ dialect: "sqlite", storage, logging: false });
}

export const sequelize = createSequelize();
