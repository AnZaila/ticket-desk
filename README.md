# ticket-desk

工单练习项目。前后端在同一个仓库：`apps/api` 是接口，`apps/web` 是页面，`packages/shared` 是两边共用的规则。

手敲对照看 [GUIDE.md](./GUIDE.md)。提交历史和步骤对齐，一步一笔。

## 当前能做的事

- `GET /api/health`
- `POST /api/tickets` 创建工单，写入 MySQL
- `GET /api/tickets?q=&status=&page=` 筛选和分页

数据库在本机端口 3307，接口在 4000。

```powershell
Copy-Item apps\api\.env.example apps\api\.env
docker compose up -d
pnpm install
pnpm db:init
pnpm dev:api
```
