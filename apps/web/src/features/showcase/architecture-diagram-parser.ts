/** Parses a generic `architecture-diagram` fenced JSON block into a structured
 * layered architecture model for native interactive rendering. */

export type ArchitectureTone = 'control' | 'platform' | 'business' | 'planned' | 'neutral';

export interface ArchitectureBandItem {
  title: string;
  detail?: string;
}

export interface ArchitectureBand {
  id: string;
  title: string;
  subtitle?: string;
  tone: ArchitectureTone;
  items: ArchitectureBandItem[];
}

export interface ArchitectureFlowArrow {
  label: string;
  from: string;
  to: string;
}

export interface ArchitectureTenant {
  id: string;
  label: string;
  note?: string;
  active?: boolean;
}

export interface ArchitectureCapability {
  text: string;
  emphasis?: boolean;
}

export interface ArchitectureSubCard {
  title: string;
  detail: string;
}

export interface ArchitectureModuleCard {
  id: string;
  title: string;
  tone: ArchitectureTone;
  columns?: ArchitectureCapability[][];
  items?: ArchitectureCapability[];
  subcards?: ArchitectureSubCard[];
  footer?: string;
}

export interface ArchitectureModuleLink {
  from: string;
  to: string;
  label: string;
  direction?: 'right' | 'left';
}

export interface ArchitectureBusinessLine {
  id: string;
  title: string;
  tone: ArchitectureTone;
  dashed?: boolean;
  badge?: string;
  rows: {
    label: string;
    arrowTo?: string;
    tag?: string;
    note?: string;
  }[];
  footnote?: string[];
}

export interface ArchitectureInstance {
  id: string;
  title: string;
  note?: string;
  tenants: ArchitectureTenant[];
  boundaryLabel: string;
  boundaryNote?: string;
  modules: ArchitectureModuleCard[];
  moduleLinks: ArchitectureModuleLink[];
  busLabel?: string;
  businessLines: ArchitectureBusinessLine[];
}

export interface ParsedArchitectureDiagram {
  topBand?: ArchitectureBand;
  topFlow?: ArchitectureFlowArrow;
  instance: ArchitectureInstance;
  bottomFlow?: ArchitectureFlowArrow;
  bottomBand?: ArchitectureBand;
}

const VALID_TONES = new Set<ArchitectureTone>(['control', 'platform', 'business', 'planned', 'neutral']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asTone(value: unknown, fallback: ArchitectureTone): ArchitectureTone {
  return typeof value === 'string' && VALID_TONES.has(value as ArchitectureTone)
    ? (value as ArchitectureTone)
    : fallback;
}

function parseBand(raw: unknown, fallbackTone: ArchitectureTone): ArchitectureBand | undefined {
  if (!isRecord(raw)) return undefined;
  const id = asString(raw.id);
  const title = asString(raw.title);
  if (!id || !title || !Array.isArray(raw.items)) return undefined;
  const items: ArchitectureBandItem[] = [];
  for (const entry of raw.items) {
    if (!isRecord(entry)) continue;
    const itemTitle = asString(entry.title);
    if (!itemTitle) continue;
    items.push({ title: itemTitle, detail: asString(entry.detail) });
  }
  if (!items.length) return undefined;
  return {
    id,
    title,
    subtitle: asString(raw.subtitle),
    tone: asTone(raw.tone, fallbackTone),
    items,
  };
}

function parseFlow(raw: unknown): ArchitectureFlowArrow | undefined {
  if (!isRecord(raw)) return undefined;
  const label = asString(raw.label);
  const from = asString(raw.from);
  const to = asString(raw.to);
  if (!label || !from || !to) return undefined;
  return { label, from, to };
}

function parseCapabilities(raw: unknown): ArchitectureCapability[] {
  if (!Array.isArray(raw)) return [];
  const list: ArchitectureCapability[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      list.push({ text: item.trim() });
    } else if (isRecord(item) && asString(item.text)) {
      list.push({ text: asString(item.text)!, emphasis: Boolean(item.emphasis) });
    }
  }
  return list;
}

export function parseArchitectureDiagram(source: string): ParsedArchitectureDiagram | null {
  const fenced = source.trim().match(/^```architecture-diagram\r?\n([\s\S]+?)\r?\n```$/);
  if (!fenced) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(fenced[1]);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || !isRecord(parsed.instance)) return null;

  const inst = parsed.instance;
  const id = asString(inst.id);
  const title = asString(inst.title);
  const boundaryLabel = asString(inst.boundaryLabel);
  if (!id || !title || !boundaryLabel) return null;
  if (!Array.isArray(inst.modules) || !inst.modules.length) return null;

  const tenants: ArchitectureTenant[] = Array.isArray(inst.tenants)
    ? inst.tenants.flatMap((entry) => {
        if (!isRecord(entry) || !asString(entry.id) || !asString(entry.label)) return [];
        return [
          {
            id: asString(entry.id)!,
            label: asString(entry.label)!,
            note: asString(entry.note),
            active: Boolean(entry.active),
          },
        ];
      })
    : [];

  const modules: ArchitectureModuleCard[] = [];
  for (const entry of inst.modules) {
    if (!isRecord(entry) || !asString(entry.id) || !asString(entry.title)) continue;
    const columns = Array.isArray(entry.columns)
      ? entry.columns.map(parseCapabilities).filter((col) => col.length > 0)
      : undefined;
    const items = parseCapabilities(entry.items);
    const subcards: ArchitectureSubCard[] = Array.isArray(entry.subcards)
      ? entry.subcards.flatMap((sub) =>
          isRecord(sub) && asString(sub.title) && asString(sub.detail)
            ? [{ title: asString(sub.title)!, detail: asString(sub.detail)! }]
            : [],
        )
      : [];
    modules.push({
      id: asString(entry.id)!,
      title: asString(entry.title)!,
      tone: asTone(entry.tone, 'platform'),
      columns: columns?.length ? columns : undefined,
      items: items.length ? items : undefined,
      subcards: subcards.length ? subcards : undefined,
      footer: asString(entry.footer),
    });
  }
  if (!modules.length) return null;

  const moduleLinks: ArchitectureModuleLink[] = Array.isArray(inst.moduleLinks)
    ? inst.moduleLinks.flatMap((link) => {
        if (!isRecord(link) || !asString(link.from) || !asString(link.to) || !asString(link.label)) return [];
        return [
          {
            from: asString(link.from)!,
            to: asString(link.to)!,
            label: asString(link.label)!,
            direction: link.direction === 'left' ? 'left' : 'right',
          },
        ];
      })
    : [];

  const businessLines: ArchitectureBusinessLine[] = Array.isArray(inst.businessLines)
    ? inst.businessLines.flatMap((line) => {
        if (!isRecord(line) || !asString(line.id) || !asString(line.title)) return [];
        const rows = Array.isArray(line.rows)
          ? line.rows.flatMap((row) => {
              if (typeof row === 'string' && row.trim()) return [{ label: row.trim() }];
              if (!isRecord(row) || !asString(row.label)) return [];
              return [
                {
                  label: asString(row.label)!,
                  arrowTo: asString(row.arrowTo),
                  tag: asString(row.tag),
                  note: asString(row.note),
                },
              ];
            })
          : [];
        const footnote = Array.isArray(line.footnote)
          ? line.footnote.flatMap((item) => (asString(item) ? [asString(item)!] : []))
          : undefined;
        return [
          {
            id: asString(line.id)!,
            title: asString(line.title)!,
            tone: asTone(line.tone, 'business'),
            dashed: Boolean(line.dashed),
            badge: asString(line.badge),
            rows,
            footnote: footnote?.length ? footnote : undefined,
          },
        ];
      })
    : [];

  return {
    topBand: parseBand(parsed.topBand, 'control'),
    topFlow: parseFlow(parsed.topFlow),
    instance: {
      id,
      title,
      note: asString(inst.note),
      tenants,
      boundaryLabel,
      boundaryNote: asString(inst.boundaryNote),
      modules,
      moduleLinks,
      busLabel: asString(inst.busLabel),
      businessLines,
    },
    bottomFlow: parseFlow(parsed.bottomFlow),
    bottomBand: parseBand(parsed.bottomBand, 'neutral'),
  };
}
