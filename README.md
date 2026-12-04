# ticket-desk

工单练习项目。前后端是两个独立项目，放在同一个 git 仓库里：

- `api`：Express 接口。`pnpm init` 初始化。`src/main.ts` 启动，`src/app.ts` 组装路由。配置、数据库、错误处理和各功能模块分开。
- `web`：Vite + React 页面。`pnpm create vite web --template react-ts` 初始化。页面、请求、登录状态和规则分开。

状态规则在 `api/src/shared/rules.ts` 和 `web/src/domain/rules.ts` 各有一份。手敲对照看 [GUIDE.md](./GUIDE.md)。

## 当前能做的事

- `GET /api/health`
- `POST /api/tickets` 创建工单，写入 MySQL
- `GET /api/tickets?q=&status=&page=` 筛选和分页
- `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/auth/me`
- 工单接口需要登录。提交人只看自己的工单；处理人可变更状态

处理人账号：`handler@example.com` / `handler123`。在 `api` 目录执行 `pnpm db:init` 会清空并重建数据。

先开接口，再开页面。两个终端都要留着：

```powershell
cd api
Copy-Item .env.example .env
docker compose up -d
pnpm install
pnpm db:init
pnpm dev
```

```powershell
cd web
pnpm install
pnpm dev
```

打开 `http://127.0.0.1:5173`。接口在 `http://127.0.0.1:4000`。

## 表

- `users`：邮箱、密码哈希、角色（`reporter` 提交人，`handler` 处理人）
- `tickets`：标题、内容、状态、优先级、提交人
- `ticket_events`：谁在什么时候把状态从哪改到哪

## 状态

`open` 待处理，`doing` 处理中，`done` 已完成，`rejected` 已关闭。提交人只能把自己的待处理工单撤回。处理人可以从待处理改为处理中或退回，从处理中改为已完成或退回。其它跳转返回 409。

## 对话

`POST /api/chat` 用 SSE 输出。查询条件里的用户 id 只来自登录 token。模型负责决定要不要按状态筛选，不能指定查谁的工单。

数据库在本机端口 3307，接口在 4000。
