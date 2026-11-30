/** Native interactive layered architecture diagram rendered from a declarative spec.
 * Supports smooth hover relationship tracing, tenant tab preview, zoom, pan, fit and full
 * light/dark theme harmony with Zelo's showcase tokens. */
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Minus, Plus, Scan } from 'lucide-react';
import type { ArchitectureModuleLink, ParsedArchitectureDiagram } from './architecture-diagram-parser';
import { useShowcaseText } from './showcase-locale';

const MIN_SCALE = 0.36;
const MAX_SCALE = 1.9;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function ProjectArchitectureDiagram({
  data,
  expanded = false,
}: {
  data: ParsedArchitectureDiagram;
  expanded?: boolean;
}) {
  const text = useShowcaseText();
  const viewportRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [transform, setTransform] = useState({ x: 20, y: 20, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const hasFitted = useRef(false);

  const { topBand, topFlow, instance, bottomFlow, bottomBand } = data;

  const moduleIds = useMemo(() => new Set(instance.modules.map((m) => m.id)), [instance.modules]);
  const lineIds = useMemo(() => new Set(instance.businessLines.map((b) => b.id)), [instance.businessLines]);

  const activeSet = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    if (topBand && hoveredId === topBand.id) {
      set.add(instance.id);
      if (topFlow) set.add('top-flow');
    }
    if (bottomBand && hoveredId === bottomBand.id) {
      set.add(instance.id);
      if (bottomFlow) set.add('bottom-flow');
    }
    if (moduleIds.has(hoveredId)) {
      set.add('bus');
      for (const line of instance.businessLines) set.add(line.id);
      for (const link of instance.moduleLinks) {
        if (link.from === hoveredId || link.to === hoveredId) {
          set.add(link.from);
          set.add(link.to);
          set.add(`link:${link.from}:${link.to}:${link.label}`);
        }
      }
    }
    if (lineIds.has(hoveredId)) {
      set.add('bus');
      for (const mod of instance.modules) set.add(mod.id);
    }
    return set;
  }, [bottomBand, bottomFlow, hoveredId, instance, lineIds, moduleIds, topBand, topFlow]);

  const isHighlighted = (id: string) => Boolean(activeSet?.has(id));
  const isDimmed = (id: string) => Boolean(activeSet && !activeSet.has(id));

  const fitToViewport = useCallback(() => {
    const viewport = viewportRef.current;
    const board = boardRef.current;
    if (!viewport || !board) return;
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    const bw = board.offsetWidth;
    const bh = board.offsetHeight;
    if (!vw || !vh || !bw || !bh) return;
    const padX = vw < 640 ? 14 : 24;
    const padTop = vh < 480 ? 14 : 18;
    const padBottom = 56;
    const availW = Math.max(120, vw - padX * 2);
    const availH = Math.max(120, vh - padTop - padBottom);
    const nextScale = clamp(Math.min(availW / bw, availH / bh, 1), MIN_SCALE, 1);
    const x = Math.round((vw - bw * nextScale) / 2);
    const y = Math.round(padTop + (availH - bh * nextScale) / 2);
    setTransform({ x, y, scale: Number(nextScale.toFixed(3)) });
  }, []);

  useLayoutEffect(() => {
    if (!hasFitted.current) {
      hasFitted.current = true;
      fitToViewport();
    }
  }, [fitToViewport, data]);

  useEffect(() => {
    const frame = requestAnimationFrame(fitToViewport);
    return () => cancelAnimationFrame(frame);
  }, [expanded, fitToViewport]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const board = boardRef.current;
    if (!viewport || !board || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (hasFitted.current) fitToViewport();
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [fitToViewport]);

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
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: transform.x,
      originY: transform.y,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setTransform((prev) => ({
      ...prev,
      x: Math.round(dragRef.current!.originX + (event.clientX - dragRef.current!.startX)),
      y: Math.round(dragRef.current!.originY + (event.clientY - dragRef.current!.startY)),
    }));
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const linksBetween = (leftId: string, rightId: string): ArchitectureModuleLink[] =>
    instance.moduleLinks.filter(
      (link) =>
        (link.from === leftId && link.to === rightId) || (link.from === rightId && link.to === leftId),
    );

  return (
    <div className="diagram-stage arch-stage" data-dragging={dragging || undefined}>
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
          ref={boardRef}
          className="arch-board"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          }}
        >
          {/* Top Governance / Control Band */}
          {topBand && (
            <section
              className={`arch-band arch-tone-${topBand.tone}${isHighlighted(topBand.id) ? ' is-highlighted' : ''}${isDimmed(topBand.id) ? ' is-dimmed' : ''}`}
              onMouseEnter={() => setHoveredId(topBand.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <div className="arch-band-lead">
                <span className="arch-dot" aria-hidden="true" />
                <div>
                  <strong>{topBand.title}</strong>
                  {topBand.subtitle && <small>{topBand.subtitle}</small>}
                </div>
              </div>
              <div className="arch-band-items">
                {topBand.items.map((item) => (
                  <div key={item.title} className="arch-band-item">
                    <strong>{item.title}</strong>
                    {item.detail && <small>{item.detail}</small>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Top Connector */}
          {topFlow && (
            <div
              className={`arch-vflow${isHighlighted('top-flow') ? ' is-highlighted' : ''}${activeSet && !isHighlighted('top-flow') ? ' is-dimmed' : ''}`}
            >
              <span className="arch-vflow-line" aria-hidden="true" />
              <span className="arch-vflow-pill">
                {topFlow.label}
                <ArrowDown size={12} aria-hidden="true" />
              </span>
              <span className="arch-vflow-line" aria-hidden="true" />
            </div>
          )}

          {/* Main Platform Instance Frame */}
          <section className="arch-instance">
            <header className="arch-instance-head">
              <div className="arch-instance-title">
                <span className="arch-instance-mark" aria-hidden="true" />
                <h3>{instance.title}</h3>
              </div>
              {instance.note && <span className="arch-instance-note">{instance.note}</span>}
            </header>

            {instance.tenants.length > 0 && (
              <div className="arch-tenants" aria-label={instance.boundaryLabel}>
                {instance.tenants.map((tenant) => (
                  <div key={tenant.id} className={`arch-tenant${tenant.active ? ' is-active' : ''}`}>
                    <strong>{tenant.label}</strong>
                    {tenant.note && <span>{tenant.note}</span>}
                  </div>
                ))}
              </div>
            )}

            <div className="arch-boundary">
              <div className="arch-boundary-head">
                <span>{instance.boundaryLabel}</span>
                {instance.boundaryNote && <small>{instance.boundaryNote}</small>}
              </div>

              {/* Client Entry Modules Row */}
              <div className="arch-modules-row">
                {instance.modules.map((mod, index) => {
                  const nextMod = instance.modules[index + 1];
                  const between = nextMod ? linksBetween(mod.id, nextMod.id) : [];
                  return (
                    <Fragment key={mod.id}>
                      <div
                        className={`arch-module arch-tone-${mod.tone}${isHighlighted(mod.id) ? ' is-highlighted' : ''}${isDimmed(mod.id) ? ' is-dimmed' : ''}`}
                        onMouseEnter={() => setHoveredId(mod.id)}
                        onMouseLeave={() => setHoveredId(null)}
                      >
                        <div className="arch-module-head">
                          <span className="arch-dot" aria-hidden="true" />
                          <h4>{mod.title}</h4>
                        </div>
                        <div className="arch-module-body">
                          {mod.columns && (
                            <div className="arch-module-cols">
                              {mod.columns.map((col, colIndex) => (
                                <ul key={colIndex}>
                                  {col.map((cap) => (
                                    <li key={cap.text} className={cap.emphasis ? 'is-emphasis' : undefined}>
                                      {cap.text}
                                    </li>
                                  ))}
                                </ul>
                              ))}
                            </div>
                          )}
                          {mod.items && (
                            <ul>
                              {mod.items.map((cap) => (
                                <li key={cap.text} className={cap.emphasis ? 'is-emphasis' : undefined}>
                                  {cap.text}
                                </li>
                              ))}
                            </ul>
                          )}
                          {mod.subcards && (
                            <div className="arch-subcards">
                              {mod.subcards.map((sub) => (
                                <div key={sub.title} className="arch-subcard">
                                  <strong>{sub.title}</strong>
                                  <span>{sub.detail}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        {mod.footer && <footer className="arch-module-foot">{mod.footer}</footer>}
                      </div>

                      {nextMod && (
                        <div className="arch-hlinks" aria-hidden="true">
                          {between.map((link) => {
                            const key = `link:${link.from}:${link.to}:${link.label}`;
                            const active = isHighlighted(key);
                            const dim = Boolean(activeSet && !active);
                            const pointsLeft = link.direction === 'left' || link.from === nextMod.id;
                            return (
                              <div
                                key={key}
                                className={`arch-hlink${active ? ' is-highlighted' : ''}${dim ? ' is-dimmed' : ''}`}
                              >
                                <span>{link.label}</span>
                                <div className="arch-hlink-track">
                                  {pointsLeft && <ArrowLeft size={12} />}
                                  <i />
                                  {!pointsLeft && <ArrowRight size={12} />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Fragment>
                  );
                })}
              </div>

              {/* Distribution Bus Connector */}
              {instance.businessLines.length > 0 && (
                <div
                  className={`arch-bus${isHighlighted('bus') ? ' is-highlighted' : ''}${activeSet && !isHighlighted('bus') ? ' is-dimmed' : ''}`}
                >
                  <svg
                    className="arch-bus-svg"
                    viewBox="0 0 1000 46"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M 206 0 V 22 M 560 0 V 22 M 853 0 V 22 M 206 22 H 853 M 206 22 V 43 M 560 22 V 43 M 853 22 V 43" />
                  </svg>
                  <span className="arch-bus-arrows" aria-hidden="true">
                    <ArrowDown size={11} style={{ left: '20.6%' }} />
                    <ArrowDown size={11} style={{ left: '56%' }} />
                    <ArrowDown size={11} style={{ left: '85.3%' }} />
                  </span>
                  {instance.busLabel && <span className="arch-bus-pill">{instance.busLabel}</span>}
                </div>
              )}

              {/* Business Lines Row */}
              {instance.businessLines.length > 0 && (
                <div className="arch-lines-row">
                  {instance.businessLines.map((line) => (
                    <div
                      key={line.id}
                      className={`arch-line arch-tone-${line.tone}${line.dashed ? ' is-dashed' : ''}${isHighlighted(line.id) ? ' is-highlighted' : ''}${isDimmed(line.id) ? ' is-dimmed' : ''}`}
                      onMouseEnter={() => setHoveredId(line.id)}
                      onMouseLeave={() => setHoveredId(null)}
                    >
                      <div className="arch-line-head">
                        <div>
                          <span className="arch-dot" aria-hidden="true" />
                          <h4>{line.title}</h4>
                        </div>
                        {line.badge && <span className="arch-line-badge">{line.badge}</span>}
                      </div>
                      <div className="arch-line-body">
                        {line.rows.map((row, idx) => (
                          <div key={idx} className="arch-line-item">
                            <div className="arch-line-main">
                              <span>{row.label}</span>
                              {row.arrowTo && (
                                <>
                                  <ArrowRight size={12} aria-hidden="true" />
                                  <strong>{row.arrowTo}</strong>
                                </>
                              )}
                              {row.tag && <small className="arch-line-tag">{row.tag}</small>}
                            </div>
                            {row.note && <p className="arch-line-note">{row.note}</p>}
                          </div>
                        ))}
                      </div>
                      {line.footnote && (
                        <footer className="arch-line-foot">
                          {line.footnote.map((note) => (
                            <span key={note}>{note}</span>
                          ))}
                        </footer>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Bottom Connector */}
          {bottomFlow && (
            <div
              className={`arch-vflow${isHighlighted('bottom-flow') ? ' is-highlighted' : ''}${activeSet && !isHighlighted('bottom-flow') ? ' is-dimmed' : ''}`}
            >
              <span className="arch-vflow-line" aria-hidden="true" />
              <span className="arch-vflow-pill">
                {bottomFlow.label}
                <ArrowDown size={12} aria-hidden="true" />
              </span>
              <span className="arch-vflow-line" aria-hidden="true" />
            </div>
          )}

          {/* Bottom External Systems Band */}
          {bottomBand && (
            <section
              className={`arch-band arch-band-compact arch-tone-${bottomBand.tone}${isHighlighted(bottomBand.id) ? ' is-highlighted' : ''}${isDimmed(bottomBand.id) ? ' is-dimmed' : ''}`}
              onMouseEnter={() => setHoveredId(bottomBand.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <div className="arch-band-lead">
                <span className="arch-dot" aria-hidden="true" />
                <strong>{bottomBand.title}</strong>
              </div>
              <div className="arch-band-items">
                {bottomBand.items.map((item) => (
                  <div key={item.title} className="arch-band-item">
                    <strong>{item.title}</strong>
                    {item.detail && <small>{item.detail}</small>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="diagram-controls" role="toolbar" aria-label={text('画布缩放控制')}>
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
