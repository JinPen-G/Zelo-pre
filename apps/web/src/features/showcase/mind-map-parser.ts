/** Parses simple Mermaid flowchart trees into a structured hierarchy for interactive
 * mind-map rendering. Non-tree or unsupported diagrams return null so callers fall back
 * cleanly to standard Mermaid rendering. */

export type MindMapTone = 'default' | 'control' | 'platform' | 'business' | 'planned';

export interface MindMapNode {
  id: string;
  title: string;
  lines: string[];
  tone: MindMapTone;
  dashed: boolean;
  children: MindMapNode[];
}

export interface ParsedMindMap {
  root: MindMapNode;
  nodeCount: number;
}

interface RawNode {
  id: string;
  rawLabel: string;
}

const NODE_TOKEN =
  /^([A-Za-z0-9_-]+)\s*(?:\(\[([\s\S]*?)\]\)|\(([\s\S]*?)\)|\[([\s\S]*?)\]|\{([\s\S]*?)\})?$/;
const EDGE_LINE = /^(.+?)\s*(?:-->|---|\.-+->|==>)\s*(?:\|[^|]*\|\s*)?(.+)$/;

function stripQuotes(text: string): string {
  const trimmed = text.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseNodeToken(segment: string): RawNode | null {
  const cleaned = segment.trim().replace(/;$/, '').trim();
  if (!cleaned) return null;
  const match = NODE_TOKEN.exec(cleaned);
  if (!match) return null;
  const [, id, stadium, round, rect, diamond] = match;
  const raw = stadium ?? round ?? rect ?? diamond;
  return {
    id,
    rawLabel: raw !== undefined ? stripQuotes(raw) : '',
  };
}

function splitNodeLines(rawLabel: string, fallbackId: string): { title: string; lines: string[] } {
  const normalized = (rawLabel || fallbackId)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (!normalized.length) return { title: fallbackId, lines: [] };
  return {
    title: normalized[0],
    lines: normalized.slice(1),
  };
}

function resolveTone(className: string | undefined, dashed: boolean): MindMapTone {
  if (dashed) return 'planned';
  const name = (className ?? '').toLowerCase();
  if (name.includes('plan') || name.includes('draft') || name.includes('future')) return 'planned';
  if (name.includes('control') || name.includes('gov') || name.includes('admin') || name.includes('warn'))
    return 'control';
  if (name.includes('business') || name.includes('flow') || name.includes('core') || name.includes('green'))
    return 'business';
  if (name.includes('platform') || name.includes('sys') || name.includes('infra') || name.includes('blue'))
    return 'platform';
  return 'default';
}

export function parseMermaidMindMap(source: string): ParsedMindMap | null {
  const fenced = source.trim().match(/^```mermaid\r?\n([\s\S]+?)\r?\n```$/);
  const body = (fenced ? fenced[1] : source).trim();
  if (!body) return null;

  // Strip optional YAML frontmatter block (`--- ... ---`).
  const withoutFrontmatter = body.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
  const rawLines = withoutFrontmatter.split(/\r?\n/);

  const headerIndex = rawLines.findIndex((line) => line.trim() && !line.trim().startsWith('%%'));
  if (headerIndex < 0) return null;
  if (!/^(?:flowchart|graph)\s+(?:LR|RL|TB|TD)\b/i.test(rawLines[headerIndex].trim())) return null;

  const labels = new Map<string, string>();
  const childrenMap = new Map<string, string[]>();
  const parentCount = new Map<string, number>();
  const nodeOrder: string[] = [];
  const classDefs = new Map<string, { dashed: boolean }>();
  const nodeClasses = new Map<string, string>();

  const registerNode = (token: RawNode) => {
    if (!labels.has(token.id)) {
      labels.set(token.id, token.rawLabel);
      nodeOrder.push(token.id);
    } else if (token.rawLabel && !labels.get(token.id)) {
      labels.set(token.id, token.rawLabel);
    }
  };

  for (const rawLine of rawLines.slice(headerIndex + 1)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('%%')) continue;
    if (/^(?:subgraph|end)\b/i.test(line)) return null;
    if (/^linkStyle\b/i.test(line) || /^style\b/i.test(line)) continue;

    const classDefMatch = /^classDef\s+([A-Za-z0-9_-]+)\s+(.+)$/i.exec(line);
    if (classDefMatch) {
      const [, name, styles] = classDefMatch;
      classDefs.set(name, { dashed: /stroke-dasharray/i.test(styles) });
      continue;
    }

    const classAssignMatch = /^class\s+([A-Za-z0-9_,\s-]+)\s+([A-Za-z0-9_-]+);?$/i.exec(line);
    if (classAssignMatch) {
      const [, idList, className] = classAssignMatch;
      for (const id of idList
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)) {
        nodeClasses.set(id, className);
      }
      continue;
    }

    const edgeMatch = EDGE_LINE.exec(line);
    if (edgeMatch) {
      const sourceNode = parseNodeToken(edgeMatch[1]);
      const targetNode = parseNodeToken(edgeMatch[2]);
      if (!sourceNode || !targetNode) return null;
      registerNode(sourceNode);
      registerNode(targetNode);
      const list = childrenMap.get(sourceNode.id) ?? [];
      if (!list.includes(targetNode.id)) list.push(targetNode.id);
      childrenMap.set(sourceNode.id, list);
      parentCount.set(targetNode.id, (parentCount.get(targetNode.id) ?? 0) + 1);
      continue;
    }

    const soloNode = parseNodeToken(line);
    if (soloNode) {
      registerNode(soloNode);
      continue;
    }

    // Unsupported Mermaid directive — defer to standard Mermaid renderer.
    return null;
  }

  if (nodeOrder.length < 2) return null;

  const roots = nodeOrder.filter((id) => (parentCount.get(id) ?? 0) === 0);
  if (roots.length !== 1) return null;

  // Reject DAGs with shared children so every node appears exactly once in a clean tree.
  for (const count of parentCount.values()) {
    if (count > 1) return null;
  }

  const visited = new Set<string>();
  const build = (id: string): MindMapNode | null => {
    if (visited.has(id)) return null;
    visited.add(id);
    const { title, lines } = splitNodeLines(labels.get(id) ?? '', id);
    const className = nodeClasses.get(id);
    const dashed = Boolean(className && classDefs.get(className)?.dashed);
    const children: MindMapNode[] = [];
    for (const childId of childrenMap.get(id) ?? []) {
      const child = build(childId);
      if (!child) return null;
      children.push(child);
    }
    return {
      id,
      title,
      lines,
      tone: resolveTone(className, dashed),
      dashed,
      children,
    };
  };

  const root = build(roots[0]);
  if (!root || visited.size !== nodeOrder.length) return null;

  return { root, nodeCount: visited.size };
}
