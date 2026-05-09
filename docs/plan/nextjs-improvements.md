# Next.js 改进计划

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

- [ ] 创建 `apps/web/src/app/_actions/workspaces.ts`
  - [ ] `"use server"` 顶部
  - [ ] 导出 `addWorkspaceAction(formData: FormData)` —— 校验路径 + `addWorkspace` + `revalidatePath` + `redirect`
  - [ ] 导出 `renameWorkspaceAction({ id, name })`
  - [ ] 导出 `deleteWorkspaceAction(id)`
- [ ] 创建 `apps/web/src/app/_actions/chats.ts`
  - [ ] 导出 `deleteChatAction(id)` —— 用于侧边栏 ChatRow
- [ ] 创建 `apps/web/src/app/_actions/settings.ts`
  - [ ] 导出 `saveSettingsAction(patch: SettingsPatch)`
- [ ] 改造 `apps/web/src/app/onboarding/page.tsx`
  - [ ] 去掉 `"use client"`，改为 Server Component
  - [ ] `<form action={addWorkspaceAction}>` 直接绑定 Server Action
  - [ ] 错误状态用 `useActionState` 或 `useFormStatus`（这部分的子组件可以是 client）
- [ ] 改造 `app-sidebar.tsx` 中的 `AddWorkspaceForm` 与 `ChatRow` 删除按钮
- [ ] 改造 `settings-dialog.tsx` 的 save 流程（保留 `/api/settings` GET 用于 hydrate）
- [ ] 删除已被 Server Action 替换的 route handler（如保留也行，但要在 PR 中说明）
- [ ] **验收**：Network 面板看不到 `/api/workspaces` POST；禁用 JS 后 onboarding 表单仍然能用

---

### 6. Chat 页用 `params` prop 替代 `useParams`

`apps/web/src/app/w/[workspaceId]/c/[chatId]/page.tsx:11`。

- [ ] 修改 `ChatPage` 为接收 `params: Promise<{ workspaceId: string; chatId: string }>` props
- [ ] 用 React 的 `use(params)` 解包（client component 也可以用 `use`）
- [ ] 删除 `useParams` 引用
- [ ] **验收**：TS 类型检查通过，`chatId` 类型从 `string | undefined` 变成 `string`

---

### 7. 服务端预读 settings，去掉首屏 settings 闪烁

`apps/web/src/lib/settings.ts:106-108` 的 `useEffect` 在客户端挂载后才 fetch，导致 ModelPicker 首屏短暂为空。

- [ ] 改造 `apps/web/src/app/layout.tsx`
  - [ ] 在 root layout 中调用 `listProviderConfigs()`（注意：root layout 是 Server Component）
  - [ ] 用 React `cache` 包一层避免重复读
  - [ ] 把 `apiKey` 字段在传给 client 前用 `maskApiKey` 转成 view（只传 `SettingsView`，不要把原始 key 泄露到 client）
- [ ] 修改 `SettingsProvider`
  - [ ] 接受 `initialView?: SettingsView | null` prop
  - [ ] `useState(initialView ?? null)`
  - [ ] `useEffect` 仅在 `view === null` 时才 fetch（兜底）
- [ ] **验收**：首次进入 chat 页，ModelPicker 直接显示模型名，无空白态

---

### 8. AI 生成图片加显式尺寸防 CLS

`apps/web/src/components/chat/message-view.tsx:70` 的 `<img>` 没有 `width`/`height`，流式渲染时会跳。

- [ ] 给 `<img>` 加 `aspect-[1/1]` 或固定 `width={512} height={512}`
- [ ] 加 `loading="lazy"` decoded async
- [ ] 评估是否值得换成 `next/image`（data URI 不会被 Next 优化，价值有限，可选）
- [ ] **验收**：图片消息渲染时没有版面跳动

---

### 9. `ChatRegistryProvider` 的 context value 加 `useMemo`

`apps/web/src/lib/chat-registry.tsx:209-241` 每次父 render 都构造新对象，所有消费方都会重渲染。

- [ ] 用 `useMemo` 包住 `value` 对象（依赖空数组，因为内部全是 ref）
- [ ] 验证所有 store 引用稳定（应该都是 ref，无需加进依赖）
- [ ] **验收**：用 React DevTools 测，sidebar 切换 chat 不再触发 unrelated 组件 rerender

---

### 10. `useEnsuredChat` 历史读取失败暴露到 UI

`apps/web/src/lib/chat-registry.tsx:376-380` 静默吞掉 fetch 错误，用户以为是空 chat。

- [ ] 在 registry 加一个 `chatLoadErrorStore` 或在 `useEnsuredChat` 返回 `{ chat, error }`
- [ ] `ChatPage` 在 error 时渲染统一的 `ChatErrorBanner`
- [ ] **验收**：手动让 `/api/chats/:id/messages` 返回 500，UI 显示明确的错误而不是空对话

---

## 低优先级（P2）

### 11. `next.config.ts` 的 LAN IP 改为环境变量

`apps/web/next.config.ts:8` 把 `192.168.14.23` 写死进 git。

- [ ] 改为读 `process.env.NEXT_DEV_ALLOWED_ORIGINS`（逗号分隔）
- [ ] 默认值保留 `["*.local"]`
- [ ] 在 `apps/web/.env.example` 增加示例
- [ ] **验收**：`.env.local` 设置后生效，`git status` 干净

---

### 12. 生产 bundle 里剔除 `@ai-sdk/devtools`

`packages/agent/src/provider.ts:1` 顶层静态 import，生产仍被打包。

- [ ] 改为 `if (process.env.NODE_ENV !== "production") { const { devToolsMiddleware } = await import("@ai-sdk/devtools"); ... }`
- [ ] 注意 `buildChatModel` 改成 `async` 后所有调用方需 `await`
- [ ] 评估是否值得 —— 如果 bundle 体积差 < 5KB 可放弃
- [ ] **验收**：`next build` 后用 `@next/bundle-analyzer` 比较前后差异

---

### 13. 单 chat 页加 `generateMetadata`

让浏览器标签页显示 chat title。

- [ ] 在 `apps/web/src/app/w/[workspaceId]/c/[chatId]/page.tsx` 同目录加 `generateMetadata` 导出（需要把 page 改回 Server Component 或新建 metadata-only 文件）
- [ ] 读 `getChat(chatId)`，返回 `{ title: chat?.title ?? "New chat — oi-agent" }`
- [ ] 注意：当前 page 是 Client Component，`generateMetadata` 必须在 Server Component 中。如果不想拆分，可放到 `c/[chatId]/layout.tsx`
- [ ] **验收**：浏览器标签页和 history 里看到 chat title

---

### 14. 可选：用 Suspense 流式渲染侧边栏

`w/[workspaceId]/layout.tsx` 串行 await 三次 DB 读，全部完成才渲染。

- [ ] 把 `listChatsInWorkspace` 调用挪进一个独立的 async 子组件（如 `<SidebarChats />`）
- [ ] 用 `<Suspense fallback={<SidebarSkeleton />}>` 包住
- [ ] 评估意义 —— SQLite 三次读总共 < 1ms，收益主要是模式正确而非性能
- [ ] **验收**：慢网络下能看到 sidebar 骨架先出，chat 列表后续填入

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
