import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderDiagram } from '../../src/pipeline.js';

const exampleYaml = readFileSync('examples/free-space-propagation.yaml', 'utf-8');
const hybridArrayYaml = readFileSync('use-cases/hybrid-array-receiver.yaml', 'utf-8');

describe('full pipeline', () => {
  it('renders the free-space-propagation example to SVG', () => {
    const result = renderDiagram(exampleYaml);

    expect(result.success).toBe(true);
    expect(result.errors).toBeUndefined();
    expect(result.svg).toBeDefined();
  });

  it('produces valid SVG structure', () => {
    const { svg } = renderDiagram(exampleYaml);

    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('viewBox=');
    expect(svg).toContain('</svg>');
  });

  it('contains two antenna groups', () => {
    const { svg } = renderDiagram(exampleYaml);

    expect(svg).toContain('<g id="tx"');
    expect(svg).toContain('<g id="rx"');
  });

  it('contains a dashed circle for the annotation', () => {
    const { svg } = renderDiagram(exampleYaml);

    expect(svg).toContain('<circle');
    expect(svg).toContain('stroke-dasharray="8 4"');
  });

  it('computes the circle radius as the distance between tx and rx centers', () => {
    const { svg } = renderDiagram(exampleYaml);

    // tx is placed at x = padding(50) + width(27)/2 = 63.5
    // rx is placed at x = 50 + 27 + gap(100) + 27/2 = 190.5
    // distance = 190.5 - 63.5 = 127 (both at same y, so pure horizontal)
    expect(svg).toMatch(/r="127"/);
  });
});

describe('hybrid array receiver', () => {
  it('renders successfully', () => {
    const result = renderDiagram(hybridArrayYaml);
    expect(result.success).toBe(true);
    expect(result.svg).toBeDefined();
  });

  it('generates dot-separated IDs for expanded elements', () => {
    const { svg } = renderDiagram(hybridArrayYaml);
    expect(svg).toContain('id="rxSubarrays.1.elements.1.element"');
    expect(svg).toContain('id="rxSubarrays.1.elements.1.phaseShifter"');
    expect(svg).toContain('id="rxSubarrays.2.elements.4.element"');
  });

  it('contains two combiner blocks', () => {
    const { svg } = renderDiagram(hybridArrayYaml);
    expect(svg).toContain('id="rxSubarrays.1.combiner"');
    expect(svg).toContain('id="rxSubarrays.2.combiner"');
    expect(svg).toContain('2x4 Hybrid');
  });

  it('has connections from elements to phase shifters and phase shifters to combiners', () => {
    const { svg } = renderDiagram(hybridArrayYaml);
    const lines = svg!.match(/<line /g) || [];
    // 9 antenna mast lines + 16 phase shifter stubs + 10 combiner stubs + 16 connections = 51+
    expect(lines.length).toBeGreaterThanOrEqual(50);
  });

  it('viewBox fits the content', () => {
    const { svg } = renderDiagram(hybridArrayYaml);
    const match = svg!.match(/viewBox="0 0 (\d+) (\d+)"/);
    expect(match).toBeTruthy();
    const width = parseInt(match![1]);
    const height = parseInt(match![2]);
    expect(width).toBeLessThan(700);
    expect(height).toBeLessThan(900);
  });

  it('antenna in chain has port on the output side (right) for left-to-right flow', () => {
    const { svg } = renderDiagram(hybridArrayYaml);
    // In a left-to-right chain, the receive antenna radiates left (triangle on left)
    // and has its mast/port on the right, connecting to the next element.
    // The connection from antenna port to phase shifter input must flow left-to-right (x1 < x2).
    const lines = svg!.split('\n');
    const connectionLines = lines.filter(l => l.trim().startsWith('<line') && !lines[lines.indexOf(l) - 1]?.includes('<g'));
    const firstConnection = connectionLines[0];
    const match = firstConnection.match(/x1="([\d.]+)".*x2="([\d.]+)"/);
    expect(match).toBeTruthy();
    const x1 = parseFloat(match![1]);
    const x2 = parseFloat(match![2]);
    expect(x1).toBeLessThan(x2);
  });
});

describe('error handling', () => {
  it('reports parse errors for invalid YAML', () => {
    const result = renderDiagram('{ invalid yaml [[[');
    expect(result.success).toBe(false);
    expect(result.errors![0].stage).toBe('parse');
  });

  it('reports structural errors for missing objects array', () => {
    const result = renderDiagram('foo: bar');
    expect(result.success).toBe(false);
    expect(result.errors![0].stage).toBe('structural-validation');
  });

  it('reports structural errors for duplicate ids', () => {
    const yaml = `
objects:
  - type: antenna.Element
    id: tx
  - type: antenna.Element
    id: tx
`;
    const result = renderDiagram(yaml);
    expect(result.success).toBe(false);
    expect(result.errors![0].message).toContain('duplicate id');
  });

  it('reports errors for unknown object types', () => {
    const yaml = `
objects:
  - type: unknown.Thing
    id: foo
`;
    const result = renderDiagram(yaml);
    expect(result.success).toBe(false);
    expect(result.errors![0].stage).toBe('registry-lookup');
  });

  it('reports errors for unresolved references', () => {
    const yaml = `
objects:
  - type: annotation.Circle
    id: c
    center: nonexistent.center
    radius: distance(nonexistent.center, alsoMissing.center)
`;
    const result = renderDiagram(yaml);
    expect(result.success).toBe(false);
    expect(result.errors![0].stage).toBe('reference-validation');
  });

  it('reports error when signal generator is not first in a series chain', () => {
    const yaml = `
objects:
  - type: rf.SeriesChain
    id: chain
    objects:
      - type: rf.Block
        id: amp
        label: Amp
      - type: rf.SignalGenerator
        id: sigGen
`;
    const result = renderDiagram(yaml);
    expect(result.success).toBe(false);
    expect(result.errors!.some(e => e.message.includes('sigGen'))).toBe(true);
  });

  it('reports error when signal generator is not first in a parallel chain', () => {
    const yaml = `
objects:
  - type: rf.ParallelChain
    id: paths
    count: 2
    objects:
      - type: rf.Block
        id: amp
        label: Amp
      - type: rf.SignalGenerator
        id: sigGen
`;
    const result = renderDiagram(yaml);
    expect(result.success).toBe(false);
    expect(result.errors!.some(e => e.message.includes('sigGen'))).toBe(true);
  });

  it('reports error when rf.Block with inputPorts: 0 is not first in a series chain', () => {
    const yaml = `
objects:
  - type: rf.SeriesChain
    id: chain
    objects:
      - type: rf.Block
        id: amp
        label: Amp
      - type: rf.Block
        id: sink
        label: Sink
        inputPorts: 0
`;
    const result = renderDiagram(yaml);
    expect(result.success).toBe(false);
    expect(result.errors!.some(e => e.message.includes('sink'))).toBe(true);
  });

  it('allows signal generator as first element in a series chain', () => {
    const yaml = `
objects:
  - type: rf.SeriesChain
    id: chain
    objects:
      - type: rf.SignalGenerator
        id: sigGen
      - type: rf.Block
        id: amp
        label: Amp
`;
    const result = renderDiagram(yaml);
    expect(result.success).toBe(true);
  });
});

describe('explicit connections', () => {
  const baseYaml = `
objects:
  - type: rf.ParallelChain
    id: delays
    count: 2
    objects:
      - type: rf.TimeDelay
        id: delay
`;

  it('draws a line for each explicit connection', () => {
    const { success, svg } = renderDiagram(`${baseYaml}
connections:
  - from: delays.1.delay.output
    to: delays.2.delay.input
`);
    expect(success).toBe(true);
    expect(svg).toMatch(/<line x1="[\d.]+" y1="[\d.]+" x2="[\d.]+" y2="[\d.]+" stroke="#333" stroke-width="1.5" \/>\n<\/svg>/);
  });

  it('reports an unknown port in a connection', () => {
    const result = renderDiagram(`${baseYaml}
connections:
  - from: delays.1.delay.output
    to: delays.3.delay.input
`);
    expect(result.success).toBe(false);
    expect(result.errors![0].message).toContain('unknown port "delays.3.delay.input"');
  });

  it('requires from and to strings', () => {
    const result = renderDiagram(`${baseYaml}
connections:
  - from: delays.1.delay.output
`);
    expect(result.success).toBe(false);
    expect(result.errors![0].message).toContain('connections[0] must have a non-empty "to" string');
  });

  it('skips series wiring when autoConnect is false', () => {
    const chain = (autoConnect: boolean) => `
objects:
  - type: rf.SeriesChain
    id: chain
    autoConnect: ${autoConnect}
    objects:
      - type: rf.TimeDelay
        id: a
      - type: rf.TimeDelay
        id: b
`;
    const countLines = (svg: string) => (svg.match(/^  <line/gm) ?? []).length;
    expect(countLines(renderDiagram(chain(true)).svg!)).toBe(1);
    expect(countLines(renderDiagram(chain(false)).svg!)).toBe(0);
  });

  it('renders the hybrid array digital beamformer use case', () => {
    const yamlSource = readFileSync('use-cases/hybrid-array-digital-beamformer.yaml', 'utf-8');
    const result = renderDiagram(yamlSource);
    expect(result.success).toBe(true);
  });
});

describe('rf.Splitter', () => {
  const splitterYaml = (outputs: number) => `
objects:
  - type: rf.SeriesChain
    id: chain
    objects:
      - type: rf.TimeDelay
        id: delay
      - type: rf.Splitter
        id: splitter
        outputPorts: ${outputs}
      - type: rf.ParallelChain
        id: loads
        count: ${outputs}
        objects:
          - type: rf.Attenuator
            id: attenuator
`;

  it('renders a rectangle with one input branching to each output', () => {
    const { success, svg } = renderDiagram(splitterYaml(2));
    expect(success).toBe(true);
    const group = svg!.match(/<g id="splitter">[\s\S]*?<\/g>/)![0];
    expect((group.match(/<rect/g) ?? []).length).toBe(1);
    // input wire + (branch + output stub) per output
    expect((group.match(/<line/g) ?? []).length).toBe(1 + 2 * 2);
  });

  it('wires each output to a downstream path', () => {
    const { success, svg } = renderDiagram(splitterYaml(3));
    expect(success).toBe(true);
    const topLevelLines = (svg!.match(/^  <line/gm) ?? []).length;
    // delay -> splitter, plus one wire per splitter output
    expect(topLevelLines).toBe(1 + 3);
  });
});

describe('rf.Wire', () => {
  it('draws a straight line that aligns with a splitter in a column', () => {
    const { success, svg } = renderDiagram(`
objects:
  - type: layout.Group
    id: column
    direction: top-to-bottom
    gap: 40
    objects:
      - type: rf.Wire
        id: wire
      - type: rf.Splitter
        id: splitter
`);
    expect(success).toBe(true);
    const wire = svg!.match(/<g id="wire">\s*<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/)!;
    const splitterInput = svg!.match(/<g id="splitter">[\s\S]*?<line x1="([\d.]+)"/)!;
    expect(wire[2]).toBe(wire[4]);
    expect(wire[1]).toBe(splitterInput[1]);
  });
});

describe('annotation.Brace', () => {
  const braceYaml = (side: string) => `
objects:
  - type: rf.ParallelChain
    id: paths
    count: 2
    objects:
      - type: rf.Attenuator
        id: attenuator
  - type: annotation.Brace
    id: brace
    from: paths.1.attenuator.center
    to: paths.2.attenuator.center
    side: ${side}
    padding: 5
    label: "Group"
`;

  it('draws a left brace spanning the points, tip at the midpoint, with a rotated label', () => {
    const { success, svg } = renderDiagram(braceYaml('left'));
    expect(success).toBe(true);
    const d = svg!.match(/<path d="(M[^"]*Q[^"]*)"/)![1];
    const nums = d.match(/-?[\d.]+/g)!.map(Number);
    const ys = nums.filter((_, i) => i % 2 === 1);
    const xs = nums.filter((_, i) => i % 2 === 0);
    // Span is padded by 5 at both ends; the tip is the leftmost point
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    const tipIndex = xs.indexOf(Math.min(...xs));
    expect(ys[tipIndex]).toBeCloseTo((top + bottom) / 2);
    expect(svg).toMatch(/<text[^>]*transform="rotate\(-90[^>]*>Group<\/text>/);
  });

  it('places a top brace label above the tip without rotation', () => {
    const { success, svg } = renderDiagram(braceYaml('top'));
    expect(success).toBe(true);
    const text = svg!.match(/<text[^>]*>Group<\/text>/)![0];
    expect(text).not.toContain('transform');
  });
});
