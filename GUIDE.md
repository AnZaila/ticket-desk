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

浏览器打开 `http://localhost:3000/api/health`，看到 `{"ok":true}` 即可。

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
Invoke-RestMethod http://localhost:3000/api/tickets -Method Post -ContentType 'application/json' -Body '{"title":"登录页打不开","body":"点击登录没有反应","priority":"high"}'
Invoke-RestMethod 'http://localhost:3000/api/tickets?q=登录'
```

这一步要能讲清：请求体先经过 Zod，不合法就进错误处理并返回 400；合法数据放进数组，服务一关数组就没了。
