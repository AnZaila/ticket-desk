# 手敲步骤

参考项目在这个仓库，分成两个独立项目：

- `api`：接口。用 `pnpm init` 建出来，再用 `pnpm add` 装依赖，`tsc --init` 生成配置。
- `web`：页面。用 `pnpm create vite` 建出来，再装页面用到的库。

两边不共用一个 `node_modules`，也没有 workspace。状态规则各写一份：`api/src/shared/rules.ts` 和 `web/src/domain/rules.ts`。改规则时两份都要改。

接口按层放：`config` 读环境变量，`db` 管连接和表，`modules` 里每个功能有路由、业务和 SQL，`common` 放错误，`app.ts` 组装，`main.ts` 启动。页面按层放：`pages` 只负责界面，`services` 发请求，`stores` 记登录，`domain` 放规则，`layouts` 和 `router` 管外壳。

你另建两个空目录自己敲，不要改这个仓库里的文件。每一步做完再进入下一步。验收不过就停在这一步，把报错看懂再继续。

前面几笔提交是旧的目录。手敲以现在的 `api` 和 `web` 为准。

## 1. 启动服务

提交说明：初始化接口服务，提供健康检查。

```powershell
mkdir api
cd api
pnpm init --yes --init-type module
pnpm add express
pnpm add -D typescript tsx @types/node @types/express
pnpm exec tsc --init
```

`tsc --init` 生成的 `tsconfig.json` 把模块解析设成 `nodenext`，本地 `import` 要写 `.js` 后缀。`"types"` 改成 `["node"]`，否则 Node 的类型不可用。然后照着这些文件敲：

- `api/package.json` 里的 `dev` 脚本：`tsx watch src/main.ts`
- `api/src/main.ts`
- `api/src/app.ts`

`pnpm approve-builds esbuild` 会在 `api/pnpm-workspace.yaml` 里写下 `allowBuilds.esbuild`。pnpm 12 不跑这份批准，tsx 就装不完整。这个文件只批准构建，不代表两个项目合成一个 workspace。

```powershell
pnpm dev
```

浏览器打开 `http://localhost:4000/api/health`，看到 `{"ok":true}` 即可。接口用 4000。`src/config/load-env.ts` 会读取 `api/.env`，并覆盖系统里已经存在的同名变量。Windows 装了 Docker 之后，3000 一带经常被系统保留，绑不上去。

这一步要能讲清：`express()` 创建服务，`app.get` 注册路径，`res.json` 把对象发回浏览器，`listen` 开始等请求。

## 2. 内存里的工单

提交说明：用 Zod 校验内存中的工单。

在 `api` 目录执行 `pnpm add zod`。新增这些文件，并改 `api/src/app.ts`：

- `api/src/shared/rules.ts`（这一步只用到创建工单的校验）
- `api/src/common/error-handler.ts`
- `api/src/modules/ticket/ticket.routes.ts`

`app.ts` 里先 `express.json()`，再挂上 `/api/tickets`，最后挂错误处理。数组先写在路由文件顶部。没有匹配的路径返回 404，正文是 `{"message":"接口不存在"}`。

```powershell
pnpm dev
```

用下面两条命令验收。第一条应返回 201，第二条的 `total` 是 1。再发一次没有标题的请求，应返回 400。

```powershell
Invoke-RestMethod http://localhost:4000/api/tickets -Method Post -ContentType 'application/json' -Body '{"title":"登录页打不开","body":"点击登录没有反应","priority":"high"}'
Invoke-RestMethod 'http://localhost:4000/api/tickets?q=登录'
```

这一步要能讲清：请求体先经过 Zod，不合法就进错误处理并返回 400；合法数据放进数组，服务一关数组就没了。

## 3. 换成 MySQL

提交说明：把工单存进 MySQL。

在 `api` 目录执行 `pnpm add mysql2 dotenv`。新增：

- `api/docker-compose.yml`
- `api/.env.example`
- `api/src/config/load-env.ts`
- `api/src/config/env.ts`
- `api/src/db/pool.ts`
- `api/src/db/schema.sql`
- `api/src/db/init.ts`
- `api/src/modules/ticket/ticket.repository.ts`
- `api/src/modules/ticket/ticket.service.ts`

路由只做校验和调用 service。SQL 写在 repository。`package.json` 增加 `"db:init": "tsx src/db/init.ts"`。`pnpm pkg set` 写不了带冒号的脚本名，这一行直接改文件。

把示例环境文件复制成真正的 `.env`（这个文件不提交）：

```powershell
Copy-Item .env.example .env
docker compose up -d
pnpm db:init
pnpm dev
```

示例把数据库端口映射到本机 `3307`。很多电脑上 `3306` 已经装着 MySQL，这样不会撞车。`docker-compose.yml` 顶部的 `name: ticket-desk` 让容器名固定，不随目录名变成 `api`。

再发一次创建请求，然后停掉服务再启动。`GET /api/tickets` 仍能看到刚才那条，才算换库成功。

这一步要能讲清：SQL 用 `?` 占位，值放在后面的数组里；`title LIKE ?` 的百分号是自己拼进参数的，不是拼进 SQL 句子。

## 4. 注册和登录

提交说明：增加登录，并按角色限制工单状态。这一笔提交同时包含第 5 步。手敲时先把注册登录做完，再写状态规则。

在 `api` 目录执行 `pnpm add jsonwebtoken bcryptjs` 和 `pnpm add -D @types/jsonwebtoken`。`.env` 增加 `JWT_SECRET`。表结构增加 `users`。新文件：

- `api/src/common/http-error.ts`
- `api/src/modules/auth/auth.repository.ts`
- `api/src/modules/auth/auth.service.ts`
- `api/src/modules/auth/require-auth.ts`
- `api/src/modules/auth/auth.routes.ts`

注册只创建 `reporter`。密码存 bcrypt 哈希。登录成功返回 token，之后访问 `/api/auth/me` 时放在请求头：`Authorization: Bearer <token>`。

```powershell
pnpm db:init
pnpm dev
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

工单接口现在都要登录。提交人只能看自己的工单，并且只能把「待处理」撤回。处理人能看全部，并按 `open → doing → done` 推进，也可以退回。每次成功的变更写进 `ticket_events`。规则在 `api/src/shared/rules.ts` 的 `canTransition`，检查脚本是 `src/modules/ticket/transition.check.ts`。

```powershell
pnpm check
pnpm db:init
```

用第 4 步的账号创建工单，再把状态改成 `doing`，应返回 409。换处理人登录后，同样的变更应返回 200，并且 `/events` 里有一条记录。

这一步要能讲清：按钮藏不藏都不算数，服务器仍会拒绝不合法的变更。

## 6. 页面

提交说明：添加工单的登录页、列表和详情。

回到仓库根目录，用 Vite 的创建命令生成前端，不要手写 `package.json` 和 `vite.config.ts`：

```powershell
cd ..
pnpm create vite web --template react-ts --no-interactive
cd web
pnpm install
pnpm add antd @ant-design/icons @tanstack/react-query axios react-router zustand zod
```

生成出来的 `src` 换成下面这几层。页面只通过 `/api` 访问接口。`vite.config.ts` 里保留创建命令写上的 React 插件，再加开发代理，把 `/api` 转到 `http://127.0.0.1:4000`。状态规则复制一份到 `web/src/domain/rules.ts`。

- `src/router/index.tsx`：登录、列表、详情，未知地址进 404
- `src/layouts/AppLayout.tsx`
- `src/pages/login/LoginPage.tsx`
- `src/pages/ticket/TicketListPage.tsx`
- `src/pages/ticket/TicketDetailPage.tsx`
- `src/pages/not-found/NotFoundPage.tsx`
- `src/services/http.ts`、`auth.ts`、`ticket.ts`
- `src/stores/session.ts`

另开一个终端，接口保持运行。在 `web` 目录：

```powershell
pnpm dev
```

打开 `http://127.0.0.1:5173`。用处理人账号登录，能看到列表；注册一个提交人，只能看到自己新建的工单。加载失败时页面上有重试，列表为空时显示「还没有工单」。

这一步要能讲清：token 放在 Axios 请求头里；401 会清掉本地登录态并回到登录页。列表数据用 TanStack Query 管，登录用户用 Zustand 记。

## 7. 流式对话

提交说明：按当前登录用户查询工单，并用 SSE 返回答案。

详情页增加「询问我的工单」。请求写在 `web/src/services/chat.ts`，界面在 `web/src/components/chat/ChatPanel.tsx`。接口侧是 `api/src/modules/chat`：SQL 在 repository，模型和 SSE 在 service。没有 `LLM_API_KEY` 时，接口直接数当前用户的工单。有密钥时，模型只能通过 `search_tickets` 要数据，服务器用 token 里的用户 id 查询。模型参数里即使带了别的用户 id，代码也不读。

问「我还有几个没处理的？」应看到自己的待处理工单数量。模型超时或失败时，回答退回同一条统计。

这一步要能讲清：浏览器用 `fetch` 读流，因为 `EventSource` 不能加 `Authorization` 头。
