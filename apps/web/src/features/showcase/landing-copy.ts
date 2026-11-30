/** Homepage commands use the current server origin and existing Streamable HTTP contract. */
export function createLandingCommands(origin: string) {
  const endpoint = `${origin}/api/project-context/mcp`;
  return [
    {
      id: 'codex',
      label: 'Codex',
      command: `codex mcp add zelo-pre --url ${endpoint} --bearer-token-env-var PREVIEW_MCP_TOKEN`,
    },
    {
      id: 'cursor',
      label: 'Cursor',
      command: JSON.stringify(
        {
          mcpServers: {
            'zelo-pre': { url: endpoint, headers: { Authorization: 'Bearer <project-read-only-token>' } },
          },
        },
        null,
        2,
      ),
    },
    {
      id: 'http',
      label: 'HTTP',
      command: `curl "${endpoint}" -X POST -H "Authorization: Bearer <project-read-only-token>" -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" --data '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"zelo-pre-client","version":"1.0"}}}'`,
    },
  ];
}
export const LANDING_ENGLISH: Record<string, string> = {
  '让团队与 Agent': 'Let teams & agents',
  读懂需求: 'read specs',
  复用源码: 'reuse source',
  对齐规范: 'stay aligned',
  '一套上下文，直达代码。': 'One context, straight to code.',
  '集交互预览、组件源码与需求图谱于一体。接入 Zelo pre MCP，让开发 Agent 直接读取真实业务上下文与工程规范。':
    'Interactive screens, reusable source, and cited specs in one workspace. Connect Zelo pre MCP to give your coding agent grounded context and engineering standards.',
  组件与页面: 'Components & screens',
  需求与源码: 'Specs & source',
  工程治理: 'Engineering governance',
  浏览页面: 'Browse screens',
  接入方式: 'Connection method',
  复制接入命令: 'Copy connection command',
  已复制接入命令: 'Connection command copied',
  '接入命令已复制。': 'Connection command copied.',
  '复制失败，请手动复制命令。': 'Could not copy. Select and copy the command manually.',
  组件交互演示: 'Interactive component examples',
  '真实交互，而非静态切图。': 'Real interactions, not static mocks.',
  '直接上手，感受细节。': 'Hands on. Try every detail.',
  '把真实上下文，直接交给 Agent。': 'Give your agent grounded context to build.',
  '一句自然语言，即可让 Agent 检索需求原文、拉取完整组件源码或读取工程规范。先对齐依据与版本，再动手落地实现。':
    'Describe the task in plain language. Your agent fetches cited requirements, pulls complete component source, or loads engineering rules—verifying versions before writing code.',
  读取需求: 'Requirements',
  读取源码: 'Source code',
  查看更新: 'Updates',
  '连接 Zelo pre MCP，定位目标需求并梳理核心规则与验收标准。':
    'Connect to Zelo pre MCP, locate the target spec, and outline its rules and acceptance criteria.',
  '调用 `get_project_context`，确认权限范围与当前资料版本':
    'Call `get_project_context` to verify scopes and content revisions',
  '通过 `search_requirements` 检索条目，再用 `read_requirement` 读取原文':
    'Search entries with `search_requirements` and read the source via `read_requirement`',
  '核对字段、状态流转、异常边界与验收口径，不以演示代替需求':
    'Verify fields, flows, edge cases, and acceptance criteria against the spec',
  '保留原文出处与版本标识，遇口径冲突先向负责人确认':
    'Cite sources and revisions; resolve any spec conflicts with the owner first',
  '示例：目标需求已定位，附原文出处与验收清单':
    'Example: target spec located with citations and acceptance checklist',
  '查找匹配的组件或页面，将完整源码与依赖清单引入当前工程。':
    'Find a matching component or screen and bring its full source and dependencies into my project.',
  '调用 `list_components` 检索已上架的组件、区块与页面':
    'Discover published components, blocks, and screens via `list_components`',
  '通过 `get_component` 获取文件清单、依赖关系与版本':
    'Inspect files, dependencies, and revisions with `get_component`',
  '使用 `read_component_file` 分页读取源码、样式与辅助模块':
    'Read complete source, styles, and helpers via `read_component_file`',
  '核对来源声明、开源许可与依赖版本后再集成到本地工程':
    'Verify provenance, licenses, and dependency versions before integrating locally',
  '示例：源码、样式与依赖闭包已就绪，可按需接入本地工程':
    'Example: source, styles, and dependency closure ready for local integration',
  '读取平台工程治理规范，说明协作方法并核对当前工程。':
    'Load the engineering governance rules, explain the workflow, and review my project.',
  '通过 `list_governance_rules` 与 `read_governance_rule` 完整读取规范':
    'Read the full rule set via `list_governance_rules` and `read_governance_rule`',
  '提炼需求确认、任务拆分、协作边界与验证交付方法':
    'Summarize requirement alignment, task scoping, collaboration, and verification',
  '征询是否采用规范，沿用既有选择；本地需求文档按需建立':
    'Ask before adopting and honor prior choices; local requirement docs stay optional',
  '基于真实证据自查，仅在授权范围内同步 Git 并清理自产临时文件':
    'Audit with real evidence, sync Git only when authorized, and clean up temp files',
  '示例：治理规范可独立应用于任意工程，是否采用完全由你决定':
    'Example: governance rules work in any codebase; adoption is always your choice',
  '开工前先检查近期变更，列出需要重新核对的需求与源码。':
    'Check recent updates before starting and highlight specs or source that need re-checking.',
  '先调用 `read_project_updates`（`source: platform`）查看平台与规范变更':
    'Call `read_project_updates` with `source: platform` for platform and rule updates',
  '涉及业务资料时，再读取 `source: project` 下的项目范围更新':
    'Read project-scoped updates with `source: project` when business specs apply',
  '比对版本差异，重新读取受影响的需求原文与组件源码':
    'Diff revisions and re-read any affected requirements or component source',
  '同步更新本地任务与交接记录，更新日志不替代需求原文':
    'Update local tasks and handoff notes; changelogs never replace source specs',
  '示例：变更范围已核对，基于最新版本继续开发':
    'Example: changes verified—ready to proceed on the latest revisions',
  '读取中…': 'Reading…',
  已读取需求: 'Spec loaded',
  读取需求原文: 'Read source spec',
  '组件入口.tsx': 'component.tsx',
  '样式.css': 'styles.css',
  '依赖清单.json': 'dependencies.json',
  '辅助模块.ts': 'helpers.ts',
  来源与许可: 'Provenance & license',
  需求依据: 'Spec citations',
  核对原文出处与版本: 'Verify sources and revisions',
  先对齐: 'Align',
  任务协作: 'Task scope',
  '明确边界，保留他人改动': 'Keep boundaries & others’ edits',
  守范围: 'Scoped',
  验证交付: 'Verification',
  基于实测结果如实报告: 'Report actual test results & gaps',
  重证据: 'Proven',
  同步清理: 'Git & hygiene',
  '授权内提交，清理临时产物': 'Authorized sync & temp cleanup',
  可交接: 'Clean',
  '是否在你的工程中采用这套治理规范？': 'Would you adopt this engineering method in your project?',
  '开工或续接前，先同步最新变更。': 'Sync the latest changes before you build.',
  '本地开发 · 示例': 'localhost · example',
  'MCP 工作流示例': 'MCP workflow demo',
  'MCP 开发场景': 'MCP development scenarios',
  '兼容 Codex、Cursor、Claude Code 及所有支持 Streamable HTTP MCP 的开发工具。':
    'Works with Codex, Cursor, Claude Code, and any Streamable HTTP MCP client.',
  '将上述地址与后台签发的项目只读凭证填入客户端即可启用。':
    'Add this endpoint with a read-only project token issued from the console.',
  阅读接入指南: 'Read integration guide',
  查看工程治理: 'Explore governance',
  由: 'Built by',
  '设计与构建 · 源码托管于': '· Source available on',
  页脚导航: 'Footer navigation',
  更新日志: 'Changelog',
};
