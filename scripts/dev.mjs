// Sobe a API (3333) e o front-end (5173) juntos, com a saída de cada um identificada.
import { spawn } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const services = [
  { name: "api", color: "\x1b[35m", args: ["--prefix", "backend", "run", "dev"] },
  { name: "web", color: "\x1b[36m", args: ["--prefix", "web", "run", "dev"] },
];

const children = services.map(({ name, color, args }) => {
  const child = spawn(npm, args, { stdio: ["inherit", "pipe", "pipe"], shell: process.platform === "win32" });
  const prefix = `${color}[${name}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on("data", (chunk) => out.write(chunk.toString().replace(/^(?=.)/gm, prefix)));
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on("exit", (code) => {
    console.log(`${prefix}encerrado (código ${code ?? 0})`);
    stopAll();
  });
  return child;
});

function stopAll() {
  for (const child of children) if (!child.killed) child.kill("SIGTERM");
}
process.on("SIGINT", stopAll);
process.on("SIGTERM", stopAll);
