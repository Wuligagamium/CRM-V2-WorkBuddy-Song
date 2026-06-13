# CRM-V1 项目笔记

## 项目架构
- Next.js 14 (App Router) + TypeScript + Tailwind CSS
- JSON 文件数据存储 (data/*.json) + 文件系统 CRUD API (app/api/)
- Chart.js + react-chartjs-2 用于图表，纯 SVG 用于漏斗图
- React Context (AuthProvider) 管理登录状态，localStorage 持久化

## 共享布局（重要架构决策）
- 侧边栏 + AuthGuard 提升到 `app/(main)/layout.tsx` 共享布局
- `components/sidebar.tsx` 统一侧边栏组件，用 `usePathname()` 动态判断 active
- 各业务页面组件只负责 main 内容区，不再包含侧边栏
- **目的**：解决导航切换时侧边栏（含 UserCenter）重新挂载导致的刷新/闪动问题

## 页面路由
- `/` — 线索管理（首页）
- `/dashboard` — 数据仪表盘
- `/products` — 商品管理
- `/orders` — 订单管理
- `/roles` — 角色管理
- `/accounts` — 账号管理
- `/login` — 登录页（不在 (main) 路由组中）

## 关键模式
- `isReady` 标志：AuthProvider 使用 `useState(null)` + `useEffect` 读取 localStorage，`isReady` 标志防止 SSR/client hydration 不匹配
- AuthGuard 等待 `isReady` 后才检查 `isAuthenticated`
- `filterByDataScope`：当 dataScope 为 null（权限未加载）时返回全量数据
- 权限系统：页面权限 + 功能权限（查看/修改/增加/删除）+ 数据权限（全部/仅自己）

## 样式约定
- 侧边栏：`bg-[#0f172a]`，`border-slate-700/30`，导航项 `text-slate-400`/`text-slate-500`
- 主色：`#2563eb`（蓝色），success `#059669`，warning `#d97706`，danger `#dc2626`
- Funnel 漏斗图：纯 SVG 梯形 + 每阶段独立渐变色（不用 ECharts）
