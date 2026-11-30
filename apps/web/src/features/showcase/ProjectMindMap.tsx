/** Interactive horizontal mind-map canvas rendered from a parsed tree.
 * Draws smooth cubic Bezier links against measured node anchors, supports
 * branch collapsing, hover path highlighting, wheel/button zoom, pan and fit. */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { ChevronRight, ChevronsDownUp, ChevronsUpDown, Minus, Plus, Scan } from 'lucide-react';
import type { MindMapNode, MindMapTone, ParsedMindMap } from './mind-map-parser';
import { useShowcaseText } from './showcase-locale';

interface LinkSegment {
  id: string;
  parentId: string;
  childId: string;
  d: string;
  tone: MindMapTone;
  dashed: boolean;
}

const MIN_SCALE = 0.32;
const MAX_SCALE = 1.8;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function collectParentMap(node: MindMapNode, map = new Map<string, string>()): Map<string, string> {
  for (const child of node.children) {
    map.set(child.id, node.id);
    collectParentMap(child, map);
  }
  return map;
}

function collectBranchIds(node: MindMapNode, ids: string[] = []): string[] {
  for (const child of node.children) {
    if (child.children.length) {
      ids.push(child.id);
      collectBranchIds(child, ids);
    }
  }
  return ids;
}

function collectSubtree(node: MindMapNode, targetId: string, into = new Set<string>()): Set<string> {
  const walk = (current: MindMapNode, collecting: boolean) => {
    const active = collecting || current.id === targetId;
    if (active) into.add(current.id);
    for (const child of current.children) walk(child, active);
  };
  walk(node, false);
  return into;
}

function countLeaves(node: MindMapNode): number {
  if (!node.children.length) return 1;
  return node.children.reduce((sum, child) => sum + countLeaves(child), 0);
}

function renderFormattedLine(line: string, isLead: boolean) {
  const sep = line.indexOf(' · ');
  if (sep > 0) {
    return (
      <>
        <strong className="mindmap-line-key">{line.slice(0, sep)}</strong>
        <span className="mindmap-line-sep" aria-hidden="true">
          ·
        </span>
        <span className="mindmap-line-val">{line.slice(sep + 3)}</span>
      </>
    );
  }
  return isLead ? <strong className="mindmap-line-lead">{line}</strong> : <span>{line}</span>;
}

export function ProjectMindMap({ data, expanded = false }: { data: ParsedMindMap; expanded?: boolean }) {
  const text = useShowcaseText();
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLDivElement>());

  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [links, setLinks] = useState<LinkSegment[]>([]);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [transform, setTransform] = useState({ x: 24, y: 24, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const dragState = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const hasFitted = useRef(false);

  const parentMap = useMemo(() => collectParentMap(data.root), [data.root]);
  const branchIds = useMemo(() => collectBranchIds(data.root), [data.root]);
  const allCollapsed = branchIds.length > 0 && branchIds.every((id) => collapsed.has(id));

  const highlightedIds = useMemo(() => {
    if (!hoveredId) return null;
    const set = collectSubtree(data.root, hoveredId);
    let cursor: string | undefined = hoveredId;
    while (cursor) {
      set.add(cursor);
      cursor = parentMap.get(cursor);
    }
    return set;
  }, [data.root, hoveredId, parentMap]);

  const measureGeometry = useCallback(() => {
    const content = contentRef.current;
    if (!content) return;
    const contentBox = content.getBoundingClientRect();
    const scale = content.offsetWidth ? contentBox.width / content.offsetWidth : 1;
    const safeScale = scale > 0.05 ? scale : 1;
    const nextLinks: LinkSegment[] = [];

    const visit = (node: MindMapNode) => {
      if (collapsed.has(node.id)) return;
      const parentEl = nodeRefs.current.get(node.id);
      if (!parentEl) return;
      const pBox = parentEl.getBoundingClientRect();
      const x1 = (pBox.right - contentBox.left) / safeScale;
      const y1 = (pBox.top + pBox.height / 2 - contentBox.top) / safeScale;

      for (const child of node.children) {
        const childEl = nodeRefs.current.get(child.id);
        if (childEl) {
          const cBox = childEl.getBoundingClientRect();
          const x2 = (cBox.left - contentBox.left) / safeScale;
          const y2 = (cBox.top + cBox.height / 2 - contentBox.top) / safeScale;
          const dx = Math.max(24, (x2 - x1) * 0.52);
          nextLinks.push({
            id: `${node.id}->${child.id}`,
            parentId: node.id,
            childId: child.id,
            d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
            tone: child.tone,
            dashed: child.dashed,
          });
        }
        visit(child);
      }
    };

    visit(data.root);
    setCanvasSize({ width: content.offsetWidth, height: content.offsetHeight });
    setLinks(nextLinks);
  }, [collapsed, data.root]);

  const fitToViewport = useCallback(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const cw = content.offsetWidth;
    const ch = content.offsetHeight;
    if (!vw || !vh || !cw || !ch) return;
    const padX = vw < 640 ? 14 : 24;
    const padTop = vh < 480 ? 14 : 20;
    const padBottom = 56;
    const availW = Math.max(120, vw - padX * 2);
    const availH = Math.max(120, vh - padTop - padBottom);
    const nextScale = clamp(Math.min(availW / cw, availH / ch, 1), MIN_SCALE, 1);
    const x = Math.round((vw - cw * nextScale) / 2);
    const y = Math.round(padTop + (availH - ch * nextScale) / 2);
    setTransform({ x, y, scale: Number(nextScale.toFixed(3)) });
  }, []);

  useLayoutEffect(() => {
    measureGeometry();
    if (!hasFitted.current) {
      hasFitted.current = true;
      fitToViewport();
    }
  }, [measureGeometry, fitToViewport, data, collapsed]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      measureGeometry();
      fitToViewport();
    });
    return () => cancelAnimationFrame(frame);
  }, [expanded, measureGeometry, fitToViewport]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      measureGeometry();
    });
    observer.observe(viewport);
    observer.observe(content);
    return () => observer.disconnect();
  }, [measureGeometry]);

  const zoomBy = (factor: number) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const cx = viewport.clientWidth / 2;
    const cy = viewport.clientHeight / 2;
    setTransform((prev) => {
      const nextScale = clamp(Number((prev.scale * factor).toFixed(3)), MIN_SCALE, MAX_SCALE);
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        x: Math.round(cx - (cx - prev.x) * ratio),
        y: Math.round(cy - (cy - prev.y) * ratio),
      };
    });
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const factor = event.deltaY < 0 ? 1.12 : 0.89;
    setTransform((prev) => {
      const nextScale = clamp(Number((prev.scale * factor).toFixed(3)), MIN_SCALE, MAX_SCALE);
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        x: Math.round(px - (px - prev.x) * ratio),
        y: Math.round(py - (py - prev.y) * ratio),
      };
    });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    dragState.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: transform.x,
      originY: transform.y,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    const dx = event.clientX - dragState.current.startX;
    const dy = event.clientY - dragState.current.startY;
    setTransform((prev) => ({
      ...prev,
      x: Math.round(dragState.current!.originX + dx),
      y: Math.round(dragState.current!.originY + dy),
    }));
  };

  const endDrag = () => {
    dragState.current = null;
    setDragging(false);
  };

  const toggleNode = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllBranches = () => {
    setCollapsed(allCollapsed ? new Set() : new Set(branchIds));
    requestAnimationFrame(() => {
      measureGeometry();
      fitToViewport();
    });
  };

  const registerRef = (id: string) => (el: HTMLDivElement | null) => {
    if (el) nodeRefs.current.set(id, el);
    else nodeRefs.current.delete(id);
  };

  const renderBranch = (node: MindMapNode, depth: number) => {
    const hasChildren = node.children.length > 0;
    const isCollapsed = collapsed.has(node.id);
    const dimmed = Boolean(highlightedIds && !highlightedIds.has(node.id));
    const focused = hoveredId === node.id;
    const isRoot = depth === 0;
    const isLeaf = !hasChildren;

    return (
      <div key={node.id} className="mindmap-branch" data-depth={depth}>
        <div
          ref={registerRef(node.id)}
          className={`mindmap-node mindmap-tone-${node.tone}${isRoot ? ' mindmap-node-root' : isLeaf ? ' mindmap-node-leaf' : ' mindmap-node-topic'}${node.dashed ? ' mindmap-node-dashed' : ''}${dimmed ? ' is-dimmed' : ''}${focused ? ' is-focused' : ''}`}
          onMouseEnter={() => setHoveredId(node.id)}
          onMouseLeave={() => setHoveredId((current) => (current === node.id ? null : current))}
        >
          {!isRoot && <span className="mindmap-dot" aria-hidden="true" />}
          <div className="mindmap-node-copy">
            <div className="mindmap-node-title">
              {isLeaf ? renderFormattedLine(node.title, true) : node.title}
            </div>
            {node.lines.length > 0 && (
              <div className="mindmap-node-details">
                {node.lines.map((line, index) => (
                  <p key={index}>{renderFormattedLine(line, false)}</p>
                ))}
              </div>
            )}
          </div>
          {hasChildren && !isRoot && (
            <button
              type="button"
              className="mindmap-toggle"
              aria-expanded={!isCollapsed}
              aria-label={text(isCollapsed ? '展开分支' : '收起分支')}
              onClick={(event) => {
                event.stopPropagation();
                toggleNode(node.id);
              }}
            >
              <span>{countLeaves(node)}</span>
              <ChevronRight size={12} aria-hidden="true" />
            </button>
          )}
        </div>
        {hasChildren && !isCollapsed && (
          <div className="mindmap-children" data-depth={depth + 1}>
            {node.children.map((child) => renderBranch(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="diagram-stage mindmap-stage" data-dragging={dragging || undefined}>
      <div
        ref={viewportRef}
        className="diagram-viewport"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          ref={contentRef}
          className="mindmap-surface"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          }}
        >
          <svg
            className="mindmap-links"
            width={canvasSize.width}
            height={canvasSize.height}
            aria-hidden="true"
          >
            {links.map((link) => {
              const active = Boolean(
                highlightedIds && highlightedIds.has(link.parentId) && highlightedIds.has(link.childId),
              );
              const dimmed = Boolean(highlightedIds && !active);
              return (
                <path
                  key={link.id}
                  d={link.d}
                  className={`mindmap-link mindmap-link-${link.tone}${link.dashed ? ' is-dashed' : ''}${active ? ' is-active' : ''}${dimmed ? ' is-dimmed' : ''}`}
                />
              );
            })}
          </svg>
          <div className="mindmap-tree">{renderBranch(data.root, 0)}</div>
        </div>
      </div>

      <div className="diagram-controls" role="toolbar" aria-label={text('画布缩放控制')}>
        {branchIds.length > 0 && (
          <>
            <button
              type="button"
              className="diagram-control-btn"
              title={text(allCollapsed ? '展开全部' : '收起分支')}
              aria-label={text(allCollapsed ? '展开全部' : '收起分支')}
              onClick={toggleAllBranches}
            >
              {allCollapsed ? (
                <ChevronsUpDown size={14} aria-hidden="true" />
              ) : (
                <ChevronsDownUp size={14} aria-hidden="true" />
              )}
            </button>
            <span className="diagram-control-divider" aria-hidden="true" />
          </>
        )}
        <button
          type="button"
          className="diagram-control-btn"
          aria-label={text('缩小')}
          title={text('缩小')}
          disabled={transform.scale <= MIN_SCALE}
          onClick={() => zoomBy(0.86)}
        >
          <Minus size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="diagram-control-zoom"
          title={text('适应窗口')}
          onClick={fitToViewport}
        >
          {Math.round(transform.scale * 100)}%
        </button>
        <button
          type="button"
          className="diagram-control-btn"
          aria-label={text('放大')}
          title={text('放大')}
          disabled={transform.scale >= MAX_SCALE}
          onClick={() => zoomBy(1.16)}
        >
          <Plus size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="diagram-control-btn"
          aria-label={text('适应窗口')}
          title={text('适应窗口')}
          onClick={fitToViewport}
        >
          <Scan size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
