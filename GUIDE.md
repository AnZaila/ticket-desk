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
