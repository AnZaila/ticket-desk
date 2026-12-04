# ticket-desk

工单练习项目。前后端在同一个仓库：`apps/api` 是接口，`apps/web` 是页面，`packages/shared` 是两边共用的规则。

手敲对照看 [GUIDE.md](./GUIDE.md)。提交历史和步骤对齐，一步一笔。

## 当前能做的事

- `GET /api/health`
- `POST /api/tickets` 创建工单，写入 MySQL
- `GET /api/tickets?q=&status=&page=` 筛选和分页
- `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/auth/me`
- 工单接口需要登录。提交人只看自己的工单；处理人可变更状态

处理人账号：`handler@example.com` / `handler123`。`pnpm db:init` 会清空并重建数据。

页面：

```powershell
pnpm dev:web
```

打开 `http://127.0.0.1:5173`。接口需要同时开着 `pnpm dev:api`。

数据库在本机端口 3307，接口在 4000。

```powershell
Copy-Item apps\api\.env.example apps\api\.env
docker compose up -d
pnpm install
pnpm db:init
pnpm dev:api
```
