import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { syncDatabase } from "../db/models.js";
import { levelFromXp, xpForLevel } from "../lib/gamification.js";

const app = createApp();

async function signup(role: "dev" | "mei" | "ong", username: string) {
  const agent = request.agent(app);
  const register = await agent.post("/api/auth/register").send({
    firstName: "Teste",
    lastName: "Silva",
    username,
    email: `${username}@exemplo.com`,
    password: "senha1234",
    role,
    orgName: role === "dev" ? undefined : `Org ${username}`,
    acceptTerms: true,
  });
  expect(register.status).toBe(201);
  expect(register.body.devCode).toMatch(/^\d{6}$/);

  const verify = await agent.post("/api/auth/verify-email").send({ email: `${username}@exemplo.com`, code: register.body.devCode });
  expect(verify.status).toBe(200);
  expect(verify.body.user.username).toBe(username);
  return { agent, user: verify.body.user };
}

beforeAll(async () => {
  await syncDatabase({ force: true });
});

describe("níveis", () => {
  it("calcula o nível a partir do XP", () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(49)).toBe(1);
    expect(levelFromXp(50)).toBe(2);
    expect(levelFromXp(xpForLevel(6))).toBe(6);
  });
});

describe("autenticação", () => {
  it("bloqueia login sem e-mail confirmado e aceita depois da confirmação", async () => {
    const agent = request.agent(app);
    const register = await agent.post("/api/auth/register").send({
      firstName: "Ana", lastName: "Lima", username: "ana", email: "ana@exemplo.com", password: "senha1234", role: "dev", acceptTerms: true,
    });
    expect(register.status).toBe(201);

    const blocked = await agent.post("/api/auth/login").send({ identifier: "ana", password: "senha1234" });
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe("EMAIL_NOT_VERIFIED");

    const wrong = await agent.post("/api/auth/verify-email").send({ email: "ana@exemplo.com", code: "000000" === register.body.devCode ? "111111" : "000000" });
    expect(wrong.status).toBe(400);

    await agent.post("/api/auth/verify-email").send({ email: "ana@exemplo.com", code: register.body.devCode }).expect(200);
    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user).not.toHaveProperty("passwordHash");
    expect(me.body.user.xp).toBeGreaterThan(0); // XP do primeiro acesso + conquista
  });

  it("valida a senha e o nome de usuário", async () => {
    const res = await request(app).post("/api/auth/register").send({
      firstName: "Bo", lastName: "Ra", username: "a!", email: "x", password: "123", role: "dev", acceptTerms: true,
    });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields)).toEqual(expect.arrayContaining(["username", "email", "password"]));
  });

  it("recusa sessão inválida", async () => {
    await request(app).get("/api/auth/me").expect(401);
    await request(app).get("/api/auth/me").set("Authorization", "Bearer token-falso").expect(401);
    const session = await request(app).get("/api/auth/session").expect(200);
    expect(session.body.user).toBeNull();
  });
});

describe("fluxo completo de um desafio", () => {
  it("empresa publica, dev envia solução, empresa escolhe o vencedor", async () => {
    const org = await signup("ong", "ongteste");
    const dev = await signup("dev", "devteste");
    const other = await signup("dev", "outrodev");

    // Dev não pode publicar desafio
    await dev.agent.post("/api/projects").send({}).expect(403);

    const deadline = new Date(Date.now() + 10 * 86_400_000).toISOString();
    const created = await org.agent.post("/api/projects").send({
      title: "Site para a nossa ONG",
      summary: "Precisamos de um site simples para divulgar nossas ações.",
      description: "Queremos um site com páginas de sobre, eventos, doações e contato. Precisa funcionar bem no celular.",
      categories: ["Web", "Impacto social"],
      technologies: ["React", "Node.js"],
      isPaid: false,
      difficulty: "iniciante",
      deadline,
    });
    expect(created.status).toBe(201);
    expect(created.body.rewards.xp).toBeGreaterThan(0);
    const id = created.body.id;

    const list = await request(app).get("/api/projects?tech=React&status=open");
    expect(list.body.items.some((p: { id: number }) => p.id === id)).toBe(true);

    const sub = await dev.agent.post(`/api/projects/${id}/submissions`).send({
      repoUrl: "https://github.com/devteste/site-ong",
      message: "Site completo com todas as páginas pedidas e deploy na Vercel.",
    });
    expect(sub.status).toBe(201);
    expect(sub.body.rewards.badges.map((b: { id: string }) => b.id)).toContain("first-submission");

    await other.agent.post(`/api/projects/${id}/submissions`).send({ repoUrl: "javascript:alert(1)", message: "x" }).expect(400);
    const otherSub = await other.agent.post(`/api/projects/${id}/submissions`).send({
      repoUrl: "https://github.com/outrodev/site", message: "Minha versão com foco em acessibilidade.",
    });
    expect(otherSub.status).toBe(201);

    // Outro dev não vê a solução do concorrente
    const visible = await other.agent.get(`/api/projects/${id}/submissions`);
    expect(visible.body.items).toHaveLength(1);

    // Quem não é dono não escolhe vencedor
    await dev.agent.post(`/api/projects/${id}/winner`).send({ submissionId: sub.body.submission.id }).expect(403);

    const before = (await dev.agent.get("/api/auth/me")).body.user.xp;
    await org.agent.post(`/api/projects/${id}/winner`).send({ submissionId: sub.body.submission.id, feedback: "Excelente!" }).expect(200);
    const after = (await dev.agent.get("/api/auth/me")).body.user.xp;
    expect(after - before).toBeGreaterThanOrEqual(100);

    const detail = await request(app).get(`/api/projects/${id}`);
    expect(detail.body.status).toBe("closed");
    expect(detail.body.winner.dev.username).toBe("devteste");

    const profile = await request(app).get("/api/users/devteste");
    expect(profile.body.portfolio).toHaveLength(1);
    expect(profile.body.badges.find((b: { id: string }) => b.id === "first-win").earnedAt).not.toBeNull();

    const notifications = await dev.agent.get("/api/notifications");
    expect(notifications.body.items.some((n: { type: string }) => n.type === "winner")).toBe(true);

    const loser = await other.agent.get("/api/notifications");
    expect(loser.body.items.some((n: { type: string }) => n.type === "not_selected")).toBe(true);
  });

  it("comentários, respostas, curtidas e salvos", async () => {
    const org = await signup("mei", "meiteste");
    const dev = await signup("dev", "devcomenta");
    const created = await org.agent.post("/api/projects").send({
      title: "Loja virtual simples",
      summary: "Uma loja pequena para vender doces caseiros pela internet.",
      description: "Catálogo, carrinho e pedido pelo WhatsApp. Painel para atualizar preços e produtos esgotados.",
      categories: ["E-commerce"], technologies: ["Vue"], isPaid: true, reward: 300, difficulty: "intermediario",
      deadline: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    });
    const id = created.body.id;

    const comment = await dev.agent.post(`/api/projects/${id}/comments`).send({ content: "Posso usar Nuxt?" });
    expect(comment.status).toBe(201);
    await org.agent.post(`/api/projects/${id}/comments`).send({ content: "Pode sim!", parentId: comment.body.comment.id }).expect(201);

    const thread = await request(app).get(`/api/projects/${id}/comments`);
    expect(thread.body.items[0].replies).toHaveLength(1);
    expect(thread.body.items[0].replies[0].isProjectOwner).toBe(true);

    const like = await dev.agent.post(`/api/projects/${id}/like`);
    expect(like.body.likesCount).toBe(1);
    await dev.agent.post(`/api/projects/${id}/like`); // idempotente
    const unlike = await dev.agent.delete(`/api/projects/${id}/like`);
    expect(unlike.body.likesCount).toBe(0);

    await dev.agent.post(`/api/projects/${id}/bookmark`).expect(200);
    const saved = await dev.agent.get("/api/users/me/bookmarks");
    expect(saved.body.items[0].id).toBe(id);

    // Desafio pago exige recompensa mínima
    const invalid = await org.agent.post("/api/projects").send({
      title: "Outro desafio", summary: "Resumo com tamanho suficiente aqui.", description: "x".repeat(80),
      categories: ["Web"], technologies: ["React"], isPaid: true, reward: 10, difficulty: "iniciante",
      deadline: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    });
    expect(invalid.status).toBe(400);
    expect(invalid.body.fields.reward).toBeTruthy();
  });

  it("não permite baixar arquivos fora da pasta do desafio", async () => {
    const dev = await signup("dev", "curioso");
    const res = await dev.agent.get("/api/projects/1/files/..%2F..%2Fpackage.json");
    expect(res.status).toBe(400);
  });
});

describe("dados públicos", () => {
  it("ranking e estatísticas", async () => {
    const ranking = await request(app).get("/api/leaderboard");
    expect(ranking.status).toBe(200);
    expect(ranking.body.items[0].user.username).toBe("devteste");

    const monthly = await request(app).get("/api/leaderboard?period=month");
    expect(monthly.status).toBe(200);

    const stats = await request(app).get("/api/stats");
    expect(stats.body.closedProjects).toBe(1);
  });
});
