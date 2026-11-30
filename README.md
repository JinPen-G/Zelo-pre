<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="packages/preview-ui/src/brand/zelo-logo-white.svg" />
  <img src="packages/preview-ui/src/brand/zelo-logo-black.svg" alt="Zelo pre" width="260" />
</picture>
<sup><code>pre</code></sup>

<h3>面向页面展示、源码复用与 AI 协作的平台框架</h3>

<p>
  <strong>A unified platform framework for interactive React showcase, source-code registry distribution, requirement knowledge graphs, and MCP-powered AI collaboration.</strong>
</p>

<p>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D24.13-18181b?style=flat-square&logo=node.js&logoColor=white" alt="Node.js >= 24.13" />
  <img src="https://img.shields.io/badge/React-19-18181b?style=flat-square&logo=react&logoColor=61dafb" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-18181b?style=flat-square&logo=typescript&logoColor=3178c6" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/MCP-Streamable%20HTTP%20(19%20Tools)-18181b?style=flat-square" alt="MCP Streamable HTTP" />
  <a href="packages/preview-ui/NOTICE.md">
    <img src="https://img.shields.io/badge/License-Mixed%20%C2%B7%20See%20NOTICE-52525b?style=flat-square" alt="License Mixed - See NOTICE" />
  </a>
</p>

<p>
  <strong><a href="#zh-cn">简体中文</a></strong>
  &nbsp;·&nbsp;
  <strong><a href="#en">English</a></strong>
  &nbsp;|&nbsp;
  <a href="docs/文档导航.md">文档导航</a>
  &nbsp;·&nbsp;
  <a href="templates/project/README.md">项目接入</a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md">更新记录</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/JinPen-G/Zelo-pre">GitHub</a>
</p>

</div>

---

<a id="zh-cn"></a>

## 简体中文

> **快速导航：** [核心特性](#核心特性) · [架构与边界](#架构与边界) · [快速开始](#快速开始) · [接入业务内容](#接入业务内容) · [MCP 与工程治理](#mcp-与工程治理) · [验证与部署](#验证与部署) · [来源与许可](#来源与许可)

**Zelo pre** 是一个面向**交互式页面展示、组件源码分发（Registry）与 AI 工程协作（MCP）**的自托管平台框架。它集成了展示前台、管理后台、真实账号与项目级 RBAC 权限、基于原文出处的需求知识图谱、只读 MCP 服务与完整发行部署工具。

仓库内置一个公开的 **「示例」** 车组管理项目，用于演示页面接入、源码阅读与 Registry 安装。平台本身不绑定任何特定业务——即使在零业务资料的空状态下，账号与权限管理、平台文档、通用工程治理规范及 MCP 接入仍可独立运行，内容目录与图谱则呈现清晰空态。

### 核心特性

| 能力维度               | 说明                                                                                                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **展示前台与文档**     | 按页面（`page`）、组件（`component`）、区块（`block`）与功能分类组织内容；提供桌面/窄屏/全屏交互预览、同源源码阅读、主题与动效体系及平台文档。                       |
| **真实账号与权限边界** | 基于 SQLite 与服务端校验管理项目、菜单上下架、公开范围与成员授权；目录、页面、源码、需求资料及媒体资源均在服务端鉴权，而非前端隐藏。                                 |
| **Registry 源码分发**  | 通过 `/r/{projectId}/{name}.json` 与 MCP 显式输出源码、样式、辅助模块及依赖闭包，可直接按项接入其他 React 工程。                                                     |
| **原文驱动的需求图谱** | 接入可选 Markdown 业务需求资料，以「关系 / 流程」视图与明确原文出处维护节点关系、原型覆盖及影响分析；无资料时不伪造示例业务结论。                                    |
| **MCP 与工程治理**     | 内置 Streamable HTTP 只读 MCP（完整授权含 19 个工具），按 `governance:read`、`components:read`、`business:read` 细粒度签发凭证；通用治理规范可脱离业务需求单独采用。 |
| **一体化发行与部署**   | Node.js + SQLite 完整前后端构建、散列与发行校验、数据备份恢复，以及开箱即用的 `systemd` / `Nginx` 服务器模板。                                                       |

### 架构与边界

```mermaid
flowchart TB
  subgraph Biz["可选业务层 · 独立清单接入"]
    direction LR
    P["React 页面与组件源码"]
    D["Markdown PRD 与业务图谱"]
  end

  C["platform-contracts · 统一协议与项目登记"]

  subgraph Platform["Zelo pre 核心平台"]
    direction TB
    subgraph Front["前端与请求层"]
      direction LR
      W["apps/web · 展示前台 / 管理后台 / Demo"] --> CL["platform-client"]
    end
    subgraph Back["服务与领域层"]
      direction LR
      SV["platform-server / apps/api · HTTP / Registry / MCP"] --> CO["project-core · 账号 / RBAC / 图谱 / SQLite"]
    end
    CL --> SV
  end

  Shared["preview-ui & project-shared · 公共外壳 / 主题 / 平台文档 / 通用治理"]

  P --> C
  D --> C
  C --> W
  C --> SV
  Shared -. 公共 UI 与纯逻辑 .-> W
  Shared -. 文档与通用治理 .-> CO
```

| 目录                                                   | 归属     | 职责                                                          |
| ------------------------------------------------------ | -------- | ------------------------------------------------------------- |
| `apps/web`、`apps/api`                                 | 平台核心 | React 前端应用与 Node.js 服务装配入口                         |
| `packages/preview-ui`                                  | 平台核心 | 公共外壳、前台展示组件、后台控件、主题与品牌动效              |
| `packages/platform-contracts`                          | 平台核心 | 运行时公共协议、类型声明与项目/组件接入登记                   |
| `packages/platform-client`、`packages/platform-server` | 平台核心 | 浏览器请求适配、HTTP API、Registry 与 MCP 适配层              |
| `packages/project-core`                                | 平台核心 | 身份认证、权限校验、SQLite 存储、业务资料、图谱与源码读取规则 |
| `packages/project-shared`                              | 平台核心 | 纯逻辑工具、平台指南文档与通用工程治理规范                    |
| `templates/framework`、`deploy/server`                 | 交付模板 | 独立框架配置与 `systemd` / `Nginx` 部署模板                   |
| `apps/web/src/project-modules`                         | 可选业务 | 业务页面展示入口与平台适配                                    |
| `packages/component-library/src`                       | 可选业务 | 可安装的业务组件、区块与共享辅助源码                          |
| `project-content`                                      | 可选业务 | 业务需求 Markdown、概况、图谱 `graph.json` 与关联资源         |

> [!NOTE]
> 品牌已升级为 **Zelo pre**；为保持脚本与部署兼容，内部包名、环境变量（如 `PREVIEW_STATIC_ROOT`、`PREVIEW_CONTENT_ROOT`）、API 路径及存储键继续沿用原有命名。

### 快速开始

**环境要求**：Node.js `24.13.0` 或更高 `24.x` 版本，使用仓库锁文件安装依赖。

#### 1. 安装依赖并构建完整框架发行

```bash
git clone https://github.com/JinPen-G/Zelo-pre.git
cd Zelo-pre
npm ci
npm run build:framework
```

构建产物输出至 `output/framework`，包含完整 `web`、`runtime`、`tools`、公开「示例」的 `project-content` 及部署模板，并启用真实账号与权限校验。

#### 2. 启动独立框架服务

<details open>
<summary><strong>Windows PowerShell</strong></summary>

```powershell
cd output/framework
$env:PREVIEW_STATIC_ROOT = (Resolve-Path ./web).Path
$env:PREVIEW_CONTENT_ROOT = (Resolve-Path ./project-content).Path
node ./runtime/server.mjs --host 127.0.0.1 --port 5190 --origin http://127.0.0.1:5190 --data ../preview-data --bootstrap
```

</details>

<details>
<summary><strong>Linux / macOS (bash / zsh)</strong></summary>

```bash
cd output/framework
PREVIEW_STATIC_ROOT="$(pwd)/web" \
PREVIEW_CONTENT_ROOT="$(pwd)/project-content" \
node ./runtime/server.mjs --host 127.0.0.1 --port 5190 --origin http://127.0.0.1:5190 --data ../preview-data --bootstrap
```

</details>

打开 `http://127.0.0.1:5190` 即可完成首次管理员初始化，系统会同步创建「示例」项目：

- `--bootstrap` 仅用于首次初始化，后续启动可移除。
- 建议将 `--data` 指定的 SQLite 数据目录放在发行目录之外，升级发行时保留账号、权限与凭证。
- 若通过服务器 CLI 初始化，可附加 `--with-projects` 自动建立已登记项目；本地研发调试可直接运行 `npm run dev`。

### 接入业务内容

业务内容通过声明式清单与可选目录接入，公共平台代码无需跟随业务字段修改：

1. **编写源码**：在 `apps/web/src/project-modules` 编写页面展示入口；需要对外安装的组件与区块维护在 `packages/component-library/src`，显式声明源码、样式与依赖。
2. **登记清单**：准备项目清单并声明页面身份、展示类型（`page` / `component` / `block`）、功能分类与安装项，运行 `npm run project:register` 校验写入并通过 `npm run project:check` 核对。
3. **可选需求与图谱**：按需在 `project-content` 维护业务 Markdown PRD 与 `graph.json`；无需求资料时不配置资料包，不影响运行。
4. **构建与授权**：使用 `npm run build:web` 与 `npm run build:runtime` 构建含业务内容的应用发行，在管理后台配置菜单显隐、分组与访问权限。

完整字段规范、Registry 约束与目录约定见 [项目接入模板](templates/project/README.md) 与 [项目接入说明](docs/公共技术资料/项目资料/Preview-项目接入.md)。`npm run build:framework` 始终只包含公开登记的「示例」。

### MCP 与工程治理

Zelo pre 提供基于 **Streamable HTTP** 的只读 MCP 入口 `/api/project-context/mcp`。在管理后台创建项目（含空项目）并签发只读凭证后，将端点与 `Authorization: Bearer <token>` 配置到支持 MCP 的 AI 客户端即可接入：

```json
{
  "mcpServers": {
    "zelo-pre": {
      "url": "http://127.0.0.1:5190/api/project-context/mcp",
      "headers": {
        "Authorization": "Bearer <your-project-token>"
      }
    }
  }
}
```

#### 细粒度读取范围

| 权限范围          | 允许读取内容                                         |
| ----------------- | ---------------------------------------------------- |
| `governance:read` | 平台通用工程治理规范，以及项目明确发布的补充规则     |
| `components:read` | 已上架组件、区块与页面的源码清单、依赖与文件内容     |
| `business:read`   | 可选业务需求原文、页面上下文、需求图谱与项目范围更新 |

#### 推荐调用顺序

1. 连接后先调用 `get_project_context` 确认当前凭证的可读范围、资料版本与治理入口。
2. 通过 `list_governance_rules` / `read_governance_rule` 读取工程治理规范；通过 `read_project_updates`（`source: platform` 或 `project`）查看更新记录。
3. 通过 `list_components`、`get_component` 与 `read_component_file` 分页读取已上架源码；拥有 `business:read` 时可进一步查询需求与图谱影响分析。

> [!IMPORTANT]
> MCP 为**纯只读协议**，不执行源码、不修改资料，也不代替使用者确认需求或授予目标工程的写入、提交与部署权限。Agent 读完通用治理规范后应先说明方法并征询使用者是否采用，再结合实际证据自查。

### 验证与部署

根据改动范围选择对应检查，或直接运行核心质量门禁：

```bash
npm run docs:check          # 工程文档链接、命令与四册结构检查
npm run architecture:check  # 源码分层导入方向检查
npm run structure:check     # 目录与工程命名检查
npm run typecheck           # TypeScript 类型检查
npm run test:unit           # 单元测试
npm run build:framework     # 公开框架独立发行构建
```

- `npm run quality:core` 可一次性串联文档、架构、结构、类型、Lint、格式、单测与核心构建检查。
- `npm run build:core` 与 `npm run build:ui` 仅用于隔离界面检查；完整平台验证请使用 `npm run build:framework`。
- 正式部署由前端、API、接入声明与可选资料构成同一发行，运行数据独立保存。发行校验、备份恢复与服务器配置见 [部署说明](docs/公共技术资料/部署运维/Preview-更新与缓存.md)（模板与本地构建不代表真实服务器已部署）。

### 本地文件与跟踪边界

- **Git 跟踪**：平台源码、公开「示例」页面与区块、构建/检查工具、脱敏测试、公开文档及第三方许可声明。
- **本地忽略**：私有业务页面与组件、业务 PRD、内部研发文档、品牌原稿、SQLite 数据库、私有媒体及构建缓存。
- **本地登记覆盖**：公开默认清单仅保留「示例」；本地可在忽略文件中维护 `packages/platform-contracts/src/registered-projects.local.json`、`builtin-modules.local.json` 以及 `*.local.tsx` / `*.local.ts` 适配。开发与应用构建会自动校验并读取本地登记，`npm run build:framework` 则始终使用公开默认登记。
- **临时产物清理**：待清理的一次性文件统一登记于 `output/.cleanup-pending`，删除或移动前先核对实际路径、归属、占用与链接，原稿与唯一备份按用途保留。

### 来源与许可

> [!IMPORTANT]
> 框架自有实现与第三方 UI 的来源及许可分别维护，完整归属与声明见 **[packages/preview-ui/NOTICE.md](packages/preview-ui/NOTICE.md)**。
>
> 当前部分侧栏与首页交互组件包含 **Commons Clause** 限制，部分网页观察样式与重建部件仍需核定开源分发许可；在取得明确许可或完成替换之前，本项目**尚未完成整体开源发行，不能整体改标为 MIT**。

### 更多文档

- [文档导航](docs/文档导航.md) — 公开规范、模块 README 与维护入口总览
- [架构说明](docs/公共技术资料/工程规范/Preview-架构说明.md) — 分层约束、运行时边界与协议说明
- [工程治理规范](docs/公共技术资料/工程规范/Preview-工程治理规范.md) — 需求确认、协作、验证与交接规则
- [测试指南](docs/公共技术资料/工程规范/Preview-测试指南.md) · [安全指南](docs/公共技术资料/工程规范/Preview-安全指南.md) · [更新记录](CHANGELOG.md)

---

<a id="en"></a>

## English

> **Quick Links:** [Features](#features) · [Architecture & Boundaries](#architecture--boundaries) · [Quick Start](#quick-start) · [Adding Business Content](#adding-business-content) · [MCP & Governance](#mcp--engineering-governance) · [Verification & Deployment](#verification--deployment) · [Provenance & Licensing](#provenance--licensing) · [切换至简体中文](#zh-cn)

**Zelo pre** is a self-hosted platform framework for **interactive React page showcase, source-code registry distribution, and MCP-powered AI collaboration**. It ships with a showcase storefront, administration console, real user authentication with project-level RBAC, a source-cited requirement knowledge graph, a read-only MCP server, and release/deployment tooling.

The repository includes a public **Example** ("示例") fleet-group management page to demonstrate page onboarding, source inspection, and Registry installation. The framework has no hard dependency on any business project—even with zero business content, account management, platform docs, general engineering governance, and MCP remain fully functional while catalogs and graphs render clean empty states.

### Features

| Area                               | Capabilities                                                                                                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Showcase & Docs**                | Organizes pages (`page`), components (`component`), and blocks (`block`) by type and category; supports desktop/mobile/fullscreen live previews, side-by-side source reading, semantic themes, motion tokens, and platform guides.          |
| **Auth & Server-Side RBAC**        | SQLite-backed accounts, project menus, visibility toggles, and member grants. Every catalog, page, source file, PRD document, and asset is enforced on the server—never security-by-hiding.                                                 |
| **Registry Distribution**          | Serves explicit source files, styles, helpers, and dependency closures via `/r/{projectId}/{name}.json` and MCP for direct adoption in external React projects.                                                                             |
| **Evidence-Based Knowledge Graph** | Connects optional Markdown PRDs with interactive relation/process views, prototype coverage, and impact analysis backed by explicit PRD citations—never fabricating sample business rules when content is absent.                           |
| **MCP & Engineering Governance**   | Built-in Streamable HTTP read-only MCP server (19 tools at full scope) with granular tokens (`governance:read`, `components:read`, `business:read`). Standalone engineering governance rules can be adopted independently of platform PRDs. |
| **Release & Deployment**           | End-to-end Node.js + SQLite frontend/backend builds, integrity verification, backup/restore utilities, and ready-to-adapt `systemd` / `Nginx` server templates.                                                                             |

### Architecture & Boundaries

```mermaid
flowchart TB
  subgraph Biz["Optional Business Layer · Manifest-Driven"]
    direction LR
    P["React Pages & Component Source"]
    D["Markdown PRDs & Business Graph"]
  end

  C["platform-contracts · Shared Schemas & Registry"]

  subgraph Platform["Zelo pre Core Platform"]
    direction TB
    subgraph Front["Frontend & Client"]
      direction LR
      W["apps/web · Showcase / Admin / Demo"] --> CL["platform-client"]
    end
    subgraph Back["Server & Domain Core"]
      direction LR
      SV["platform-server / apps/api · HTTP / Registry / MCP"] --> CO["project-core · Auth / RBAC / Graph / SQLite"]
    end
    CL --> SV
  end

  Shared["preview-ui & project-shared · Shared Shell / Themes / Docs / Governance"]

  P --> C
  D --> C
  C --> W
  C --> SV
  Shared -. Shared UI & Pure Logic .-> W
  Shared -. Docs & Governance .-> CO
```

| Path                                                   | Layer              | Responsibility                                                                         |
| ------------------------------------------------------ | ------------------ | -------------------------------------------------------------------------------------- |
| `apps/web`, `apps/api`                                 | Platform Core      | React web application and Node.js server entrypoint                                    |
| `packages/preview-ui`                                  | Platform Core      | Shared app shell, showcase & admin controls, themes, and brand motion                  |
| `packages/platform-contracts`                          | Platform Core      | Shared runtime contracts, TypeScript declarations, and project/component registrations |
| `packages/platform-client`, `packages/platform-server` | Platform Core      | Browser API adapter, HTTP server, Registry, and MCP adapters                           |
| `packages/project-core`                                | Platform Core      | Domain rules for auth, RBAC, SQLite persistence, PRDs, graph, and source access        |
| `packages/project-shared`                              | Platform Core      | Pure utilities, platform documentation, and general engineering governance             |
| `templates/framework`, `deploy/server`                 | Delivery Templates | Standalone framework config and `systemd` / `Nginx` server templates                   |
| `apps/web/src/project-modules`                         | Optional Business  | Business page entrypoints and platform adapters                                        |
| `packages/component-library/src`                       | Optional Business  | Installable business components, blocks, and shared library helpers                    |
| `project-content`                                      | Optional Business  | Optional Markdown PRDs, overviews, `graph.json`, and linked assets                     |

> [!NOTE]
> While the platform brand is **Zelo pre**, internal package identifiers, environment variables (`PREVIEW_STATIC_ROOT`, `PREVIEW_CONTENT_ROOT`), API routes, and storage keys retain their original names for backward compatibility.

### Quick Start

**Prerequisites**: Node.js `24.13.0` or newer `24.x`, using `npm` with the repository lockfile.

#### 1. Install dependencies & build the standalone framework

```bash
git clone https://github.com/JinPen-G/Zelo-pre.git
cd Zelo-pre
npm ci
npm run build:framework
```

Outputs a complete standalone release under `output/framework` containing `web`, `runtime`, `tools`, the public Example `project-content`, and deployment templates—wired with full authentication and RBAC.

#### 2. Run the framework server

<details open>
<summary><strong>Linux / macOS (bash / zsh)</strong></summary>

```bash
cd output/framework
PREVIEW_STATIC_ROOT="$(pwd)/web" \
PREVIEW_CONTENT_ROOT="$(pwd)/project-content" \
node ./runtime/server.mjs --host 127.0.0.1 --port 5190 --origin http://127.0.0.1:5190 --data ../preview-data --bootstrap
```

</details>

<details>
<summary><strong>Windows PowerShell</strong></summary>

```powershell
cd output/framework
$env:PREVIEW_STATIC_ROOT = (Resolve-Path ./web).Path
$env:PREVIEW_CONTENT_ROOT = (Resolve-Path ./project-content).Path
node ./runtime/server.mjs --host 127.0.0.1 --port 5190 --origin http://127.0.0.1:5190 --data ../preview-data --bootstrap
```

</details>

Visit `http://127.0.0.1:5190` to create the initial administrator account and seed the Example project:

- `--bootstrap` is only required on first initialization and can be omitted on subsequent starts.
- Keep the SQLite `--data` directory outside the release directory so accounts, grants, and tokens persist across upgrades.
- When bootstrapping via server CLI, pass `--with-projects` to seed registered projects. For local development with hot reload, run `npm run dev`.

### Adding Business Content

Business content plugs in through explicit manifests without touching shared platform code:

1. **Author source code**: Add page entrypoints under `apps/web/src/project-modules`, and place reusable/installable components or blocks in `packages/component-library/src` with explicit file and dependency lists.
2. **Register a manifest**: Declare page IDs, display kinds (`page` / `component` / `block`), categories, and Registry entries; register via `npm run project:register` and validate with `npm run project:check`.
3. **Attach PRDs & graph (optional)**: Place Markdown requirements and `graph.json` under `project-content`. Omitting a content pack never blocks the platform.
4. **Build & configure access**: Build the full app with `npm run build:web` and `npm run build:runtime`, then manage menu visibility and user grants in the admin console.

See [Project Onboarding Template](templates/project/README.md) and [Project Integration Guide](docs/公共技术资料/项目资料/Preview-项目接入.md) for manifest schemas and constraints. `npm run build:framework` always builds strictly against the public Example registration.

### MCP & Engineering Governance

Zelo pre exposes a **read-only Streamable HTTP MCP endpoint** at `/api/project-context/mcp`. Create a project (even an empty one) in the admin console, issue a scoped token, and configure your MCP client:

```json
{
  "mcpServers": {
    "zelo-pre": {
      "url": "http://127.0.0.1:5190/api/project-context/mcp",
      "headers": {
        "Authorization": "Bearer <your-project-token>"
      }
    }
  }
}
```

#### Token Scopes

| Scope             | Accessible Resources                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `governance:read` | General platform engineering governance rules and explicitly published project supplements |
| `components:read` | Published component, block, and page manifests, dependencies, and source files             |
| `business:read`   | Optional business PRDs, page contexts, requirement graph, and project-scoped updates       |

#### Recommended Agent Flow

1. Call `get_project_context` first to inspect granted scopes, revisions, and governance instructions.
2. Use `list_governance_rules` and `read_governance_rule` for engineering rules, and `read_project_updates` (`source: platform` or `project`) for updates.
3. Use `list_components`, `get_component`, and `read_component_file` to retrieve published source files; with `business:read`, query PRDs and graph impact analysis.

> [!IMPORTANT]
> MCP is strictly **read-only**—it never executes source code, modifies repository files, or grants write, commit, or deployment authority. Agents should summarize the governance workflow and ask the user before adopting it in a target codebase.

### Verification & Deployment

Run targeted checks matching your change scope, or run the core quality gate:

```bash
npm run docs:check          # Validate documentation links, npm scripts, and doc layout
npm run architecture:check  # Enforce layer import boundaries
npm run structure:check     # Enforce directory layout and naming conventions
npm run typecheck           # TypeScript type checking
npm run test:unit           # Unit test suite
npm run build:framework     # Standalone public framework release build
```

- Run `npm run quality:core` to execute docs, architecture, structure, typecheck, lint, formatting, unit tests, and core build checks together.
- `npm run build:core` and `npm run build:ui` are for isolated UI verification; use `npm run build:framework` for full platform verification.
- Production releases bundle web assets, API runtime, registrations, and optional content as a single immutable artifact while keeping runtime data external. See the [Deployment & Caching Guide](docs/公共技术资料/部署运维/Preview-更新与缓存.md) (templates and local builds do not imply an active server deployment).

### Local Files & Tracking Boundaries

- **Tracked in Git**: Core platform source, the public Example page and block, build/verification tooling, sanitized tests, public documentation, and third-party license notices.
- **Kept local (gitignored)**: Private business modules, PRDs, internal engineering records, raw brand source files, SQLite databases, private media, and build caches.
- **Local registration overlays**: Public defaults track only the Example project. Local environments may maintain gitignored `packages/platform-contracts/src/registered-projects.local.json`, `builtin-modules.local.json`, and `*.local.tsx` / `*.local.ts` adapters. Dev and app builds load local overlays; `npm run build:framework` always uses public defaults.
- **Cleanup tracking**: Pending disposable artifacts are tracked under `output/.cleanup-pending`. Always verify exact paths, ownership, locks, and links before moving or deleting files.

### Provenance & Licensing

> [!IMPORTANT]
> First-party platform code and third-party UI attributions/licenses are maintained separately. See **[packages/preview-ui/NOTICE.md](packages/preview-ui/NOTICE.md)** for full notices and provenance manifests.
>
> Certain sidebar and homepage integrations carry **Commons Clause** restrictions, and some browser-observed styles and reconstructed widgets require open-source distribution clearance. Until licensed or replaced, this repository **is not ready for open-source redistribution and must not be relabeled wholesale as MIT**.

### Documentation

- [Documentation Index](docs/文档导航.md) — Central map of guides, module READMEs, and maintenance entrypoints
- [Architecture Overview](docs/公共技术资料/工程规范/Preview-架构说明.md) — Layer boundaries, runtime contracts, and adapters
- [Engineering Governance](docs/公共技术资料/工程规范/Preview-工程治理规范.md) — Requirements confirmation, collaboration, verification, and handoff rules
- [Testing Guide](docs/公共技术资料/工程规范/Preview-测试指南.md) · [Security Guide](docs/公共技术资料/工程规范/Preview-安全指南.md) · [Changelog](CHANGELOG.md)
