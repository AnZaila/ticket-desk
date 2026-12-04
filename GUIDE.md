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
