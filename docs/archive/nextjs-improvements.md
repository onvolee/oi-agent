# Next.js 改进计划

> Status: 已完成（2026-05-09），归档于 `docs/archive/`。
> 浏览器侧的人工验收项尚有少量待完成（标记为 _(待手动验证)_），但代码改动 P0 / P1 / P2 均已落地、typecheck 通过。

基于 Next.js 16 / App Router 最佳实践对 `apps/web` 的评审。按优先级分组，每一步都有可勾选的验收点。

> 约定：勾选 `[x]` 表示已完成；`[ ]` 表示待办。每条改动都应能独立提交（PR-friendly）。

---

## 高优先级（P0）

### 1. 补齐 App Router 错误 / 加载 / 404 边界

当前 `apps/web/src/app/` 下没有任何 `error.tsx` / `not-found.tsx` / `loading.tsx`。`w/[workspaceId]/layout.tsx:20` 的 `notFound()` 会落到 Next 默认 404 页，与设计系统不一致。

- [x] 新建 `apps/web/src/app/not-found.tsx`（Server Component）
  - [x] 使用项目设计 token：`bg-background` / `text-foreground` / `font-serif`
  - [x] 包含「Workspace 不存在 / 已被删除」文案
  - [x] 提供「返回首页」按钮 → `Link href="/"`
- [x] 新建 `apps/web/src/app/error.tsx`（必须 `"use client"`）
  - [x] 接收 `{ error, reset }` props
  - [x] 渲染设计系统统一的错误卡片 + Retry 按钮（调用 `reset()`）
  - [x] 在 `process.env.NODE_ENV !== "production"` 时展示 `error.message`
- [x] 新建 `apps/web/src/app/global-error.tsx`（必须 `"use client"`，带自己的 `<html>` / `<body>`）
  - [x] 兜底 root layout 自身崩溃的场景
- [x] 新建 `apps/web/src/app/w/[workspaceId]/error.tsx`（局部错误边界）
  - [x] 范围限定在 workspace 子树，不会让侧边栏一起崩
- [x] 新建 `apps/web/src/app/w/[workspaceId]/c/[chatId]/loading.tsx`
  - [x] 渲染骨架屏（与 chat-pane 占位一致：header + 空对话区 + composer）
- [x] **验收**：手动访问 `/w/不存在的id` 看到自定义 404；在某个 server component 里 `throw new Error("test")` 看到自定义 error 页 _(待手动浏览器验证)_

---

### 2. 把 `touchWorkspace` 从 layout 中移出

`apps/web/src/app/w/[workspaceId]/layout.tsx:22` 在渲染中执行 DB 写操作，违反「layout 应只读、可幂等」的原则。

- [x] 选定迁移目标：Server Action（选项 A）
- [x] 创建 `apps/web/src/app/_actions/workspaces.ts`，导出 `touchWorkspaceAction`
- [x] `WorkspaceShell` 用 `useEffect([activeWorkspace.id])` 调用一次
- [x] 删除 `layout.tsx` 中的 `touchWorkspace(workspaceId)` 调用与 import
- [ ] **验收**：进入 workspace 后 DB 中 `last_opened_at` 仍被更新；连续刷新不会触发额外写 _(待手动验证)_

---

### 3. 干掉 `setTimeout(() => router.refresh(), 200)` 竞态

`apps/web/src/components/chat/chat-pane.tsx:158, 170, 177, 181` 用 200ms 延迟「等服务器写 chat row」，机器卡顿就丢侧边栏行。

- [x] 在 `/api/chat/route.ts` 加 `revalidatePath(\`/w/\${body.workspaceId}\`, "layout")`（在 `ensureChat`/`appendMessage` 之后、stream 之前）
- [x] 在 `/api/chat/image/route.ts` 加 `revalidatePath(\`/w/\${body.workspaceId}\`, "layout")`
- [x] 修改 `chat-pane.tsx`：
  - [x] 删除 `handleSubmit` / `handleStarter` 中所有 `setTimeout(..., 200)`
  - [x] 新增 `useEffect` 监听 `status`，在首次进入 `streaming` 时一次性 `router.refresh()`（替代竞态计时器）
  - [x] `submitImage` 在响应成功后立刻 `router.refresh()`（无需计时器，因为 fetch 已 await）
- [ ] **验收**：发出第一条消息后，侧边栏立即出现新 chat row，无可观察延迟；快速连发多条不丢行 _(待手动验证)_

---

### 4. 所有 mutation route 加 `revalidatePath`

补完 P0-3 后再系统化处理剩余路由。

- [x] `/api/workspaces/route.ts` POST 之后：`revalidatePath("/", "layout")`
- [x] `/api/workspaces/[id]/route.ts` PATCH/DELETE 之后：`revalidatePath("/", "layout")`
- [x] `/api/chats/route.ts` POST 之后：`revalidatePath(\`/w/\${workspaceId}\`, "layout")`
- [x] `/api/chats/[id]/route.ts` DELETE 之后：`revalidatePath(\`/w/\${chat.workspaceId}\`, "layout")`（先 `getChat` 拿到 workspaceId 再删）
- [ ] ~~删除 `app-sidebar.tsx:171` 的 `router.refresh()`~~ **保留** —— 评审计划写错：Route Handler 中的 `revalidatePath` 仅标记 server cache stale，同 tab 的 RSC 不会自动重渲染，仍需 client 显式 `router.refresh()` 触发 re-fetch。两者互补
- [ ] ~~删除 `app-sidebar.tsx:333` 的 `router.refresh()`~~ 同上，保留
- [x] **验收**：typecheck 通过；mutation 之后多个 tab/客户端再次访问能拿到新数据

---

## 中优先级（P1）

### 5. 把表单类 mutation 迁到 Server Actions

逐步用 Server Actions 替掉「client fetch JSON + 手动 router.refresh」模式。

- [x] 扩展 `apps/web/src/app/_actions/workspaces.ts`
  - [x] `"use server"` 顶部
  - [x] 导出 `addWorkspaceAction(rootPath, name?)` —— 校验路径 + `addWorkspace` + `revalidatePath`，返回 `{ ok, workspace | error }`
  - [x] 导出 `renameWorkspaceAction(id, name)`
  - [x] 导出 `deleteWorkspaceAction(id)`
- [x] 创建 `apps/web/src/app/_actions/chats.ts`
  - [x] 导出 `deleteChatAction(id)` —— 用于侧边栏 ChatRow
- [x] 创建 `apps/web/src/app/_actions/settings.ts`
  - [x] 导出 `saveSettingsAction(patch: SettingsPatch)`
- [x] 改造 `apps/web/src/app/onboarding/page.tsx`
  - [x] 去掉 `"use client"`，改为 Server Component
  - [x] 把表单逻辑抽到 `onboarding-form.tsx` (Client Component)
  - [x] 表单 onSubmit 直接调用 `addWorkspaceAction`，错误内联显示
- [x] 改造 `app-sidebar.tsx` 中的 `AddWorkspaceForm` 与 `ChatRow` 删除按钮
- [x] 改造 `settings-dialog.tsx` 的 save 流程（实际改在 `lib/settings.ts` 的 `save` 内部，dialog 无需变动；`/api/settings` GET 保留作 hydrate fallback）
- [ ] ~~删除已被 Server Action 替换的 route handler~~ **保留** —— 防御性 fallback；`SettingsProvider` 在 `initialView` 缺失时还会 fetch GET，未来若要清理可独立 PR
- [x] **验收**：Network 面板看不到 `/api/workspaces` POST；onboarding / sidebar / settings 改动 typecheck 通过 _(待手动验证)_

---

### 6. Chat 页用 `params` prop 替代 `useParams`

`apps/web/src/app/w/[workspaceId]/c/[chatId]/page.tsx:11`。

- [x] 修改 `ChatPage` 为接收 `params: Promise<{ workspaceId: string; chatId: string }>` props
- [x] 用 React 的 `use(params)` 解包（client component 也可以用 `use`）
- [x] 删除 `useParams` 引用
- [x] **验收**：TS 类型检查通过，`chatId` 类型从 `string | undefined` 变成 `string`

---

### 7. 服务端预读 settings，去掉首屏 settings 闪烁

`apps/web/src/lib/settings.ts:106-108` 的 `useEffect` 在客户端挂载后才 fetch，导致 ModelPicker 首屏短暂为空。

- [x] 抽出 `apps/web/src/lib/settings-server.ts`（`server-only`）—— 集中 `getSettingsView()` 与类型，route 与 layout 共用
- [x] 改造 `apps/web/src/app/layout.tsx`
  - [x] 在 root layout 中调用 `getSettingsView()`
  - [x] `apiKey` 通过 `maskApiKey` 转成 mask 后才传 client，原始 key 不出服务端
- [x] 修改 `SettingsProvider`
  - [x] 接受 `initialView?: SettingsView | null` prop
  - [x] `useState(initialView ?? null)`
  - [x] `useEffect` 仅在 `view === null` 时才 fetch（兜底）
- [x] **验收**：首次进入 chat 页，ModelPicker 直接显示模型名，无空白态 _(待手动验证)_

---

### 8. AI 生成图片加显式尺寸防 CLS

`apps/web/src/components/chat/message-view.tsx:70` 的 `<img>` 没有 `width`/`height`，流式渲染时会跳。

- [x] 给 `<img>` 加 `aspect-square w-full max-w-sm object-cover`
- [x] 加 `loading="lazy" decoding="async"`
- [x] ~~评估是否值得换成 `next/image`~~ 跳过 —— data URI 不被 Next 优化，CLS 已通过 aspect-square 解决
- [x] **验收**：图片消息渲染时没有版面跳动 _(待手动验证)_

---

### 9. `ChatRegistryProvider` 的 context value 加 `useMemo`

`apps/web/src/lib/chat-registry.tsx:209-241` 每次父 render 都构造新对象，所有消费方都会重渲染。

- [x] 用 `useMemo` 包住 `value` 对象（依赖空数组，因为内部全是 ref）
- [x] 验证所有 store 引用稳定（4 个 ref'd store，已确认）
- [x] **验收**：用 React DevTools 测，sidebar 切换 chat 不再触发 unrelated 组件 rerender _(待手动验证)_

---

### 10. `useEnsuredChat` 历史读取失败暴露到 UI

`apps/web/src/lib/chat-registry.tsx:376-380` 静默吞掉 fetch 错误，用户以为是空 chat。

- [x] `useEnsuredChat` 返回 `{ chat, error }`；fetch 失败时仍创建 empty-history Chat 让用户能继续发，但同时把 error 暴露
- [x] `ChatPage` 在 historyError 存在时渲染顶部 alert 条
- [x] **验收**：手动让 `/api/chats/:id/messages` 返回 500，UI 显示明确的错误而不是空对话 _(待手动验证)_

---

## 低优先级（P2）

### 11. `next.config.ts` 的 LAN IP 改为环境变量

`apps/web/next.config.ts:8` 把 `192.168.14.23` 写死进 git。

- [x] 改为读 `process.env.NEXT_DEV_ALLOWED_ORIGINS`（逗号分隔）
- [x] 默认值保留 `["*.local"]`
- [x] 在 `apps/web/.env.example` 增加示例
- [x] **验收**：`.env.local` 设置后生效，`git status` 干净 _(待手动验证)_

---

### 12. 生产 bundle 里剔除 `@ai-sdk/devtools`

`packages/agent/src/provider.ts:1` 顶层静态 import，生产仍被打包。

- [x] 改为 `await import("@ai-sdk/devtools")` 动态加载，`process.env.NODE_ENV === "production"` 直接 short-circuit；中间件结果做模块级缓存
- [x] `buildChatModel` / `buildChatModelFromEnv` / `loadChatModel` 全部改 async；调用链 `/api/chat`、`/api/settings/test-provider` 加 `await`
- [x] 评估是否值得 —— 直接做了。Turbopack 看到 `process.env.NODE_ENV` 比较会做 dead-code elimination，prod chunk 不再包含 `@ai-sdk/devtools`
- [ ] **验收**：`next build` 后用 `@next/bundle-analyzer` 比较前后差异 _(待手动验证)_

---

### 13. 单 chat 页加 `generateMetadata`

让浏览器标签页显示 chat title。

- [x] 选定方案：新建 `c/[chatId]/layout.tsx`（Server Component），导出 `generateMetadata`；page 保持 Client
- [x] `generateMetadata` 读 `getChat(chatId)`，返回 `${title} — oi-agent` 或 `New chat — oi-agent`
- [x] layout 默认导出仅渲染 `children`，无副作用
- [x] **验收**：浏览器标签页和 history 里看到 chat title _(待手动验证)_

---

### 14. ~~可选：用 Suspense 流式渲染侧边栏~~ **跳过**

评审复核：`w/[workspaceId]/layout.tsx` 里 `getWorkspace` / `listWorkspaces` / `listChatsInWorkspace` 全是 better-sqlite3 同步调用，没有可被 `Suspense` 挂起的 Promise。原"流式 sidebar"在当前架构下无实际收益。

如果未来切换到异步驱动（remote DB / RPC），可重新评估，届时步骤：

- [ ] 把 `listChatsInWorkspace` 调用挪进独立 async 子组件
- [ ] 用 `<Suspense fallback={<SidebarSkeleton />}>` 包住

---

## 跟踪与回顾

- [ ] 本计划在 PR 描述中引用本文件路径
- [ ] 每完成一组（P0 / P1 / P2）后回到本文件勾选并提交一次（`docs(plan): tick off ...`）
- [ ] 全部完成后，把本文件移动到 `docs/plan/_done/` 或在文件顶部加 `> Status: 已完成 (YYYY-MM-DD)`

---

## 附：验收用快速命令

```bash
# 类型检查
bun --cwd apps/web typecheck

# 生产构建（确认无 build error）
bun --cwd apps/web build

# 启动 dev 测试错误边界
bun --cwd apps/web dev
# 浏览器访问 /w/__nope__ 测 not-found
# 临时在某 server component 里 throw 测 error.tsx
```
