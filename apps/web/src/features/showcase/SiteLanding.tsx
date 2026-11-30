/** Platform homepage: Animate UI composition with Zelo pre copy and MCP entry points.
 * Demonstrations are independent of business packages and do not make live MCP requests. */
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bot, Code2, Component, FileText, ShieldCheck } from 'lucide-react';
import { Button as AnimatedButton } from '@animate-ui/react/primitives/buttons/button';
import {
  ReducedMotionConfig,
  ease,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import {
  LandingAgentDemo,
  LandingCommand,
  LandingHeroTitle,
  LandingOrbit,
  type LandingCommandOption,
  type LandingScenario,
} from '@preview/ui/landing';
import { useShowcaseText } from './showcase-locale';
import { createLandingCommands } from './landing-copy';

const REPOSITORY = 'https://github.com/JinPen-G/Zelo-pre';
function Actions({
  primary = '接入 MCP',
  secondary = '浏览页面',
  secondaryTo = '/pages',
}: {
  primary?: string;
  secondary?: string;
  secondaryTo?: string;
}) {
  const text = useShowcaseText();
  return (
    <div className="home-actions">
      <AnimatedButton asChild className="home-button home-button-primary">
        <Link to="/docs/ai">{text(primary)}</Link>
      </AnimatedButton>
      <AnimatedButton asChild className="home-button home-button-secondary">
        <Link to={secondaryTo}>{text(secondary)}</Link>
      </AnimatedButton>
    </div>
  );
}
export function SiteLanding({ openingReady = true }: { openingReady?: boolean }) {
  const text = useShowcaseText();
  const reduce = useShouldReduceMotion();
  const reveal = useTempoTransition({ duration: 0.7, ease: ease.out });
  const ready = openingReady || reduce;
  const rise = (index: number) => ({
    initial: false as const,
    animate: ready
      ? { opacity: 1, y: 0, filter: 'blur(0px)' }
      : { opacity: 0, y: reduce ? 0 : 20, filter: 'blur(10px)' },
    transition: { ...reveal, delay: index * 0.09 },
  });
  const commands: LandingCommandOption[] = createLandingCommands(window.location.origin);
  const scenarios: LandingScenario[] = [
    {
      id: 'requirements',
      label: text('读取需求'),
      preview: 'read',
      prompt: text('连接 Zelo pre MCP，定位目标需求并梳理核心规则与验收标准。'),
      steps: [
        text('调用 `get_project_context`，确认权限范围与当前资料版本'),
        text('通过 `search_requirements` 检索条目，再用 `read_requirement` 读取原文'),
        text('核对字段、状态流转、异常边界与验收口径，不以演示代替需求'),
        text('保留原文出处与版本标识，遇口径冲突先向负责人确认'),
      ],
      result: text('示例：目标需求已定位，附原文出处与验收清单'),
    },
    {
      id: 'source',
      label: text('读取源码'),
      preview: 'source',
      prompt: text('查找匹配的组件或页面，将完整源码与依赖清单引入当前工程。'),
      steps: [
        text('调用 `list_components` 检索已上架的组件、区块与页面'),
        text('通过 `get_component` 获取文件清单、依赖关系与版本'),
        text('使用 `read_component_file` 分页读取源码、样式与辅助模块'),
        text('核对来源声明、开源许可与依赖版本后再集成到本地工程'),
      ],
      result: text('示例：源码、样式与依赖闭包已就绪，可按需接入本地工程'),
    },
    {
      id: 'governance',
      label: text('工程治理'),
      preview: 'governance',
      prompt: text('读取平台工程治理规范，说明协作方法并核对当前工程。'),
      steps: [
        text('通过 `list_governance_rules` 与 `read_governance_rule` 完整读取规范'),
        text('提炼需求确认、任务拆分、协作边界与验证交付方法'),
        text('征询是否采用规范，沿用既有选择；本地需求文档按需建立'),
        text('基于真实证据自查，仅在授权范围内同步 Git 并清理自产临时文件'),
      ],
      result: text('示例：治理规范可独立应用于任意工程，是否采用完全由你决定'),
    },
    {
      id: 'updates',
      label: text('查看更新'),
      preview: 'updates',
      prompt: text('开工前先检查近期变更，列出需要重新核对的需求与源码。'),
      steps: [
        text('先调用 `read_project_updates`（`source: platform`）查看平台与规范变更'),
        text('涉及业务资料时，再读取 `source: project` 下的项目范围更新'),
        text('比对版本差异，重新读取受影响的需求原文与组件源码'),
        text('同步更新本地任务与交接记录，更新日志不替代需求原文'),
      ],
      result: text('示例：变更范围已核对，基于最新版本继续开发'),
    },
  ];
  return (
    <ReducedMotionConfig>
      <main id="main" className="home-landing">
        <section className="home-hero">
          <motion.div className="home-framework-pill" {...rise(0)}>
            <Link to="/docs">
              <Code2 size={14} />
              React
            </Link>
            <Link to="/docs/ai">
              <Bot size={14} />
              MCP
            </Link>
          </motion.div>
          <LandingHeroTitle
            ready={ready}
            prefix={text('让团队与 Agent')}
            phrases={[text('读懂需求'), text('复用源码'), text('对齐规范')]}
            suffix={text('一套上下文，直达代码。')}
          />
          <motion.p className="home-lead" {...rise(5)}>
            {text(
              '集交互预览、组件源码与需求图谱于一体。接入 Zelo pre MCP，让开发 Agent 直接读取真实业务上下文与工程规范。',
            )}
          </motion.p>
          <motion.div className="home-hero-connect" {...rise(6)}>
            <LandingCommand options={commands} text={text} />
            <Actions />
          </motion.div>
          <motion.div className="home-capabilities" {...rise(7)}>
            <span>
              <Component size={16} />
              {text('组件与页面')}
            </span>
            <span>
              <FileText size={16} />
              {text('需求与源码')}
            </span>
            <span>
              <ShieldCheck size={16} />
              {text('工程治理')}
            </span>
          </motion.div>
        </section>
        <LandingOrbit text={text} />
        <section className="home-ai-section" data-slot="home-ai" aria-labelledby="home-agent-heading">
          <span className="home-ai-badge">
            <Bot size={14} />
            Zelo pre MCP
          </span>
          <h2 id="home-agent-heading">{text('把真实上下文，直接交给 Agent。')}</h2>
          <p className="home-lead">
            {text(
              '一句自然语言，即可让 Agent 检索需求原文、拉取完整组件源码或读取工程规范。先对齐依据与版本，再动手落地实现。',
            )}
          </p>
          <LandingAgentDemo key={text('读取需求')} scenarios={scenarios} text={text} />
          <div className="home-connect-bottom">
            <p>{text('兼容 Codex、Cursor、Claude Code 及所有支持 Streamable HTTP MCP 的开发工具。')}</p>
            <LandingCommand options={commands} text={text} />
            <span className="home-connect-note">
              {text('将上述地址与后台签发的项目只读凭证填入客户端即可启用。')}
            </span>
            <Actions
              primary="阅读接入指南"
              secondary="查看工程治理"
              secondaryTo="/docs/ai?anchor=%E5%B7%A5%E7%A8%8B%E6%B2%BB%E7%90%86"
            />
          </div>
        </section>
        <footer className="home-footer">
          <p>
            {text('由')}{' '}
            <a href="https://github.com/JinPen-G" target="_blank" rel="noreferrer">
              JinPen-G
            </a>{' '}
            {text('设计与构建 · 源码托管于')}{' '}
            <a href={REPOSITORY} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </p>
          <nav aria-label={text('页脚导航')}>
            <Link to="/docs">{text('文档')}</Link>
            <a href={REPOSITORY} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <Link to="/docs/changelog">{text('更新日志')}</Link>
          </nav>
        </footer>
      </main>
    </ReducedMotionConfig>
  );
}
