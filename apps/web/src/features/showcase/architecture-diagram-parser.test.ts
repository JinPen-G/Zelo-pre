import { describe, expect, it } from 'vitest';
import { parseArchitectureDiagram } from './architecture-diagram-parser';

describe('parseArchitectureDiagram', () => {
  it('parses a valid layered architecture diagram block', () => {
    const source = [
      '```architecture-diagram',
      JSON.stringify({
        topBand: {
          id: 'control',
          title: 'Control Plane',
          subtitle: 'Standalone',
          tone: 'control',
          items: [{ title: 'Tenants', detail: 'Provisioning' }],
        },
        topFlow: { label: 'Dispatch config', from: 'control', to: 'instance' },
        instance: {
          id: 'instance',
          title: 'Platform Instance',
          note: 'Multi-tenant',
          tenants: [{ id: 'a', label: 'Tenant A', active: true }],
          boundaryLabel: 'Tenant Boundary',
          modules: [
            { id: 'ops', title: 'Operations', tone: 'platform', items: [{ text: 'Orders', emphasis: true }] },
            { id: 'corp', title: 'Corporate', tone: 'platform', items: ['Quotas'] },
          ],
          moduleLinks: [{ from: 'ops', to: 'corp', label: 'Contracts', direction: 'right' }],
          busLabel: 'Business capabilities',
          businessLines: [
            { id: 'line-a', title: 'Core Line', tone: 'business', rows: [{ label: 'Booking' }] },
            { id: 'line-b', title: 'Planned Line', tone: 'planned', dashed: true, rows: ['Self-service'] },
          ],
        },
      }),
      '```',
    ].join('\n');

    const result = parseArchitectureDiagram(source);
    expect(result).not.toBeNull();
    expect(result?.topBand?.title).toBe('Control Plane');
    expect(result?.instance.modules).toHaveLength(2);
    expect(result?.instance.businessLines[1]).toMatchObject({
      id: 'line-b',
      tone: 'planned',
      dashed: true,
    });
  });

  it('returns null for non-architecture blocks or invalid JSON', () => {
    expect(parseArchitectureDiagram('```mermaid\nflowchart LR\na-->b\n```')).toBeNull();
    expect(parseArchitectureDiagram('```architecture-diagram\n{not-json}\n```')).toBeNull();
  });
});
