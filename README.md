# HastyDEV, reimaginado

> **Otimizando anos depois o TCC totalmente com IA.**
> Fork de [Hasty-DEV/HastyDEV](https://github.com/Hasty-DEV/HastyDEV) (continuação de [Portela03/HastyDEV](https://github.com/Portela03/HastyDEV)), reescrito de ponta a ponta com IA: back-end, front-end, regras de negócio, segurança, gamificação e design.

A HastyDEV conecta **pequenos negócios (MEIs) e ONGs** que precisam de soluções digitais a **devs em início de carreira** que precisam de experiência real. Organizações publicam desafios com prazo e recompensa, devs enviam soluções, a organização escolhe a vencedora, e quem vence leva o prêmio, XP e um case no portfólio.

A metodologia descrita no TCC original ("empresas postam tarefas, devs competem pela melhor solução, a empresa escolhe e recompensa") agora funciona do começo ao fim.

---

## Como rodar

Requisitos: **Node.js 20.19 ou mais recente** (testado no 24). Não precisa de banco de dados externo: por padrão a API usa SQLite e cria dados de demonstração na primeira execução.

```bash
npm run setup   # instala as dependências da API e do front
npm run dev     # sobe a API (localhost:3333) e o front (localhost:5173)
```

Abra **http://localhost:5173**.

### Contas de demonstração

Senha de todas: `hasty123`. Na tela de login (em desenvolvimento) há botões para entrar com um clique.

| Perfil | E-mail | O que dá para ver |
| --- | --- | --- |
| Dev | `dev@hastydev.com` | Painel com nível e XP, solução enviada, um desafio vencido no portfólio |
| MEI | `mei@hastydev.com` | Padaria com desafio aguardando a escolha da vencedora |
| ONG | `ong@hastydev.com` | ONG com desafios voluntários e comentários de devs |

Para recriar o banco com os dados de demonstração: `npm run seed`.

### Outros comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev:api` / `npm run dev:web` | Sobe só a API ou só o front |
| `npm test` | Testes de integração da API (Vitest + Supertest) |
| `npm run typecheck` | Checagem de tipos dos dois projetos |
| `npm run build` | Build de produção da API (`backend/dist`) e do front (`web/dist`) |

### Configuração

Copie `backend/.env.example` para `backend/.env` se quiser mudar algo. Os principais pontos:

- `JWT_SECRET`: obrigatório em produção (mínimo de 32 caracteres).
- `DB_DIALECT=mysql` e `DB_*`: para usar MySQL no lugar do SQLite.
- `SMTP_*`: para enviar e-mails de verdade. Sem SMTP, o código de verificação aparece no terminal da API e, em desenvolvimento, na própria tela.
- `WEB_ORIGIN`: origem do front liberada no CORS.

---

## O que mudou em relação ao TCC

### Problemas corrigidos

| Antes | Agora |
| --- | --- |
| Token de login passado pela URL entre a landing e a plataforma | Sessão em cookie `httpOnly`, `SameSite`, com revogação por versão do token |
| `GET` do usuário devolvia o hash da senha | Serializers explícitos: só sai o que cada tela precisa |
| Verificação de token sem checar a assinatura do JWT | JWT verificado em toda requisição, conta precisa estar confirmada |
| Download de arquivos vulnerável a *path traversal* | Nomes aleatórios no disco, lista de extensões permitidas e checagem de caminho |
| Bloqueio por tentativas de login nunca contava | 5 tentativas erradas bloqueiam a conta por 15 minutos |
| Núcleo do produto (enviar solução e escolher vencedor) não existia | Fluxo completo com notificações, XP e portfólio |
| Configurações e Ajuda vazias; landing e plataforma em apps separados | Um único app, com todas as telas funcionando |
| MongoDB conectado sem uso, MySQL obrigatório | SQLite sem configuração (MySQL opcional) |

### Funcionalidades

**Para devs**
- Explorar desafios com busca, filtros (situação, tipo, dificuldade, organização, categoria, tecnologia), ordenação e paginação, tudo refletido na URL.
- Enviar, editar e retirar solução até o prazo.
- Painel com nível, XP da semana, sequência de dias, desafios recomendados pelas suas habilidades e prazos chegando.
- Perfil público com portfólio dos desafios vencidos, conquistas, habilidades e links.
- Ranking geral, do mês e dos últimos 7 dias.
- Salvar desafios, curtir, comentar e responder.

**Para MEIs e ONGs**
- Publicar e editar desafios com pré-visualização ao vivo, etiquetas sugeridas, recompensa ou voluntariado, dificuldade, prazo e anexos (até 10 arquivos).
- Ver as soluções recebidas e escolher a vencedora com um recado, que vai para o portfólio de quem venceu.
- Painel com o que precisa de decisão, soluções recentes e indicadores.

**Para todo mundo**
- Cadastro com confirmação de e-mail por código, recuperação de senha e troca de senha que encerra as outras sessões.
- Gamificação: 6 títulos de nível (Estagiário a Lenda), 11 conquistas, XP por entrar todo dia, comentar, publicar, enviar e vencer, com comemoração ao subir de nível.
- Notificações (comentários, respostas, soluções, vitórias, prazos e conquistas).
- Busca rápida com `Ctrl/Cmd + K`, tema claro e escuro, layout responsivo com navegação inferior no celular.
- Acessibilidade: navegação por teclado, foco visível, rótulos e erros ligados aos campos, `prefers-reduced-motion` respeitado.

---

## Arquitetura

```
backend/   API REST (Node, Express 5, TypeScript, Sequelize, Zod)
  src/config      variáveis de ambiente validadas
  src/db          conexão e modelos (usuários, desafios, soluções, comentários, XP, conquistas...)
  src/lib         autenticação, gamificação, upload, e-mail, códigos, erros, serializers
  src/routes      auth, projects, users, comments, notifications, misc
  src/__tests__   testes de integração
web/       SPA (React 19, Vite 7, Tailwind CSS 4, TanStack Query, React Router 7, Radix UI)
  src/components  ui (botões, campos, diálogos...) e domain (bilhete do desafio, nível, notificações...)
  src/pages       marketing, auth e app
  src/lib         cliente da API, sessão, consultas, recompensas, tema
scripts/   utilitário para subir API e front juntos
```

Principais rotas da API (todas sob `/api`):

- `auth`: `register`, `verify-email`, `resend-verification`, `login`, `logout`, `logout-all`, `me`, `session`, `forgot-password`, `reset-password`, `password`
- `projects`: listagem com filtros, `meta`, detalhe, criar, editar, remover, `files`, `like`, `bookmark`, `comments`, `submissions`, `winner`
- `users`: `me` (perfil, avatar, painel, soluções, desafios, salvos) e perfil público `/:username`
- `notifications`, `comments/:id`, `leaderboard`, `stats`, `gamification`, `contact`, `health`

### Segurança

Senhas com bcrypt, sessão em cookie `httpOnly`, Helmet, CORS restrito, limite de requisições nas rotas sensíveis, validação com Zod em todas as entradas, códigos de verificação com hash, validade de 15 minutos e limite de tentativas, uploads com tamanho, quantidade e extensão limitados, avatar reprocessado com Sharp, respostas que não revelam se um e-mail existe na recuperação de senha.

### Deploy

- **Front**: `web/` está pronto para a Vercel (`vercel.json` com fallback de SPA). Em produção, configure o proxy ou um domínio para `/api` e `/uploads`.
- **API**: qualquer serviço Node (Railway, Render, Fly). Defina `NODE_ENV=production`, `JWT_SECRET`, `WEB_ORIGIN` e, de preferência, MySQL e SMTP. Em produção a API não cria dados de demonstração.

---

## Time do TCC original

Lucas Quinteiro Campos, Jefferson Laurindo da Silva, Portela e Thiago.

Licença e termos de uso: veja [license](license).
