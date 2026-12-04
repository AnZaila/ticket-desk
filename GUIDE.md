# 手敲步骤

参考项目在这个仓库。你另建一个文件夹自己敲，例如 `ticket-desk-mine`。每一步对应一笔提交，做完再进入下一步。

验收不过就停在这一步，把报错看懂再继续。

## 1. 启动服务

提交说明：初始化接口服务，提供健康检查。

在空目录执行：

```powershell
pnpm init
```

然后照着这些文件敲：

- `package.json`（仓库根，只要名字、`dev:api` 脚本和 `engines`）
- `pnpm-workspace.yaml`（里面的 `allowBuilds.esbuild` 要保留，否则 tsx 依赖的 esbuild 不会完成安装）
- `apps/api/package.json`
- `apps/api/tsconfig.json`
- `apps/api/src/index.ts`
- `.gitignore`

安装并启动：

```powershell
pnpm install
pnpm dev:api
```

浏览器打开 `http://localhost:4000/api/health`，看到 `{"ok":true}` 即可。接口用 4000。`src/load-env.ts` 会读取 `apps/api/.env`，并覆盖系统里已经存在的同名变量。Windows 装了 Docker 之后，3000 一带经常被系统保留，绑不上去。

这一步要能讲清：`express()` 创建服务，`app.get` 注册路径，`res.json` 把对象发回浏览器，`listen` 开始等请求。

## 2. 内存里的工单

提交说明：用 Zod 校验内存中的工单。

新增这些文件，并改 `apps/api/src/index.ts`、`apps/api/package.json`：

- `packages/shared/package.json`
- `packages/shared/src/index.ts`
- `apps/api/src/middleware/error.ts`
- `apps/api/src/routes/tickets.ts`

`index.ts` 里先 `express.json()`，再挂上 `/api/tickets`，最后挂错误处理。数组先写在路由文件顶部。

```powershell
pnpm install
pnpm dev:api
```

用下面两条命令验收。第一条应返回 201，第二条的 `total` 是 1。再发一次没有标题的请求，应返回 400。

```powershell
Invoke-RestMethod http://localhost:4000/api/tickets -Method Post -ContentType 'application/json' -Body '{"title":"登录页打不开","body":"点击登录没有反应","priority":"high"}'
Invoke-RestMethod 'http://localhost:4000/api/tickets?q=登录'
```

这一步要能讲清：请求体先经过 Zod，不合法就进错误处理并返回 400；合法数据放进数组，服务一关数组就没了。

## 3. 换成 MySQL

提交说明：把工单存进 MySQL。

新增：

- `docker-compose.yml`
- `apps/api/.env.example`
- `apps/api/src/env.ts`
- `apps/api/src/db.ts`
- `apps/api/src/db/schema.sql`
- `apps/api/src/db/init.ts`
- `apps/api/src/services/ticket.ts`

路由文件不再保存数组，只调用 service。`index.ts` 第一行是 `import 'dotenv/config'`，要写在其它 import 之前。

把示例环境文件复制成真正的 `.env`（这个文件不提交）：

```powershell
Copy-Item apps\api\.env.example apps\api\.env
docker compose up -d
pnpm install
pnpm db:init
pnpm dev:api
```

示例把数据库端口映射到本机 `3307`。很多电脑上 `3306` 已经装着 MySQL，这样不会撞车。

再发一次创建请求，然后停掉服务再启动。`GET /api/tickets` 仍能看到刚才那条，才算换库成功。

这一步要能讲清：SQL 用 `?` 占位，值放在后面的数组里；`title LIKE ?` 的百分号是自己拼进参数的，不是拼进 SQL 句子。

## 4. 注册和登录

提交说明：增加登录，并按角色限制工单状态。这一笔提交同时包含第 5 步。手敲时先把注册登录做完，再写状态规则。

`.env` 增加 `JWT_SECRET`。表结构增加 `users`。新文件：

- `apps/api/src/http/errors.ts`
- `apps/api/src/services/auth.ts`
- `apps/api/src/middleware/auth.ts`
- `apps/api/src/routes/auth.ts`

注册只创建 `reporter`。密码存 bcrypt 哈希。登录成功返回 token，之后访问 `/api/auth/me` 时放在请求头：`Authorization: Bearer <token>`。

```powershell
pnpm install
pnpm db:init
pnpm dev:api
```

```powershell
Invoke-RestMethod http://127.0.0.1:4000/api/auth/register -Method Post -ContentType 'application/json' -Body '{"email":"a@example.com","name":"小安","password":"secret1"}'
$login = Invoke-RestMethod http://127.0.0.1:4000/api/auth/login -Method Post -ContentType 'application/json' -Body '{"email":"a@example.com","password":"secret1"}'
Invoke-RestMethod http://127.0.0.1:4000/api/auth/me -Headers @{ Authorization = "Bearer $($login.token)" }
```

不带 token 访问 `/api/auth/me` 应返回 401。

这一步要能讲清：token 里只放用户 id；每次请求再查数据库，拿到当前用户。密码原文不进数据库，也不出现在返回值里。

## 5. 角色和状态

提交说明：与第 4 步同一笔提交。对照这一节把权限和状态变更补上。

`pnpm db:init` 会清空并重建表，再写入处理人 `handler@example.com` / `handler123`。

工单接口现在都要登录。提交人只能看自己的工单，并且只能把「待处理」撤回。处理人能看全部，并按 `open → doing → done` 推进，也可以退回。每次成功的变更写进 `ticket_events`。规则在 `packages/shared/src/index.ts` 的 `canTransition`。

```powershell
pnpm --filter @ticket-desk/api check
pnpm db:init
```

用第 4 步的账号创建工单，再把状态改成 `doing`，应返回 409。换处理人登录后，同样的变更应返回 200，并且 `/events` 里有一条记录。

这一步要能讲清：按钮藏不藏都不算数，服务器仍会拒绝不合法的变更。

## 6. 页面

提交说明：添加工单的登录页、列表和详情。

新目录是 `apps/web`。页面只通过 `/api` 访问接口，开发时由 Vite 代理到 `127.0.0.1:4000`。

另开一个终端：

```powershell
pnpm install
pnpm dev:web
```

打开 `http://127.0.0.1:5173`。用处理人账号登录，能看到列表；注册一个提交人，只能看到自己新建的工单。加载失败时页面上有重试，列表为空时显示「还没有工单」。

这一步要能讲清：token 放在 Axios 请求头里；401 会清掉本地登录态并回到登录页。列表数据用 TanStack Query 管，登录用户用 Zustand 记。

## 7. 流式对话

提交说明：按当前登录用户查询工单，并用 SSE 返回答案。

详情页增加「询问我的工单」。没有 `LLM_API_KEY` 时，接口直接数当前用户的工单。有密钥时，模型只能通过 `search_tickets` 要数据，服务器用 token 里的用户 id 查询。模型参数里即使带了别的用户 id，代码也不读。

问「我还有几个没处理的？」应看到自己的待处理工单数量。模型超时或失败时，回答退回同一条统计。

这一步要能讲清：浏览器用 `fetch` 读流，因为 `EventSource` 不能加 `Authorization` 头。
