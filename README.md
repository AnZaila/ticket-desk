# ticket-desk

工单练习项目。前后端在同一个仓库：`apps/api` 是接口，`apps/web` 是页面，`packages/shared` 是两边共用的规则。

手敲对照看 [GUIDE.md](./GUIDE.md)。提交历史和步骤对齐，一步一笔。

## 当前能做的事

- `GET /api/health`
- `POST /api/tickets` 创建工单，数据在内存里
- `GET /api/tickets?q=&status=&page=` 筛选和分页

```powershell
pnpm install
pnpm dev:api
```
