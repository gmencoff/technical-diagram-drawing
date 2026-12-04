import { ObjectTypeHandler } from '../object-type-handler.js';
import { AuthoringObject } from '../../types/authoring.js';
import { SceneGraphNode, Point2D } from '../../types/scene-graph.js';
import { SvgPrimitive } from '../../types/svg-primitives.js';
import { PropertyDefinition, IntegerPropertyDefinition } from '../../types/property-definition.js';
import { DEFAULT_STYLE } from '../../style-config.js';

const WIDTH = 30;
const MIN_HEIGHT = 30;
const OUTPUT_SPACING = 10;

function getHeight(outputPorts: number): number {
  return Math.max(MIN_HEIGHT, (outputPorts + 1) * OUTPUT_SPACING);
}

export const rfSplitterHandler: ObjectTypeHandler = {
  typeName: 'rf.Splitter',

  properties: {
    outputPorts: new IntegerPropertyDefinition({
      required: false,
      default: 2,
      min: 2,
      shortDescription: 'Number of output ports',
    }),
  } satisfies Record<string, PropertyDefinition>,

  expand(obj: AuthoringObject): SceneGraphNode {
    const id = obj.id;
    const outputPorts = obj.outputPorts != null ? (obj.outputPorts as number) : 2;
    const height = getHeight(outputPorts);

    const features: SceneGraphNode['features'] = [
      { kind: 'anchor', path: `${id}.center`, sourceObjectId: id, generatedBy: 'rf.Splitter' },
      { kind: 'metric', path: `${id}.bounds`, sourceObjectId: id, generatedBy: 'rf.Splitter', value: { width: WIDTH, height } },
      { kind: 'port', path: `${id}.input`, role: 'input', sourceObjectId: id, generatedBy: 'rf.Splitter' },
    ];
    for (let i = 0; i < outputPorts; i++) {
      features.push({ kind: 'port', path: `${id}.output[${i}]`, role: 'output', sourceObjectId: id, generatedBy: 'rf.Splitter' });
    }

    return {
      id,
      type: obj.type,
      sourceObjectId: id,
      generatedBy: 'rf.Splitter',
      features,
      properties: { outputPorts },
    };
  },

  getChainGaps(): { inputGap: number; outputGap: number } {
    return { inputGap: 15, outputGap: 15 };
  },

  render(node: SceneGraphNode): SvgPrimitive[] {
    const centerFeature = node.features.find(f => f.path === `${node.id}.center`);
    if (!centerFeature || centerFeature.kind !== 'anchor' || !centerFeature.value) {
      return [];
    }
    const { x, y } = centerFeature.value as Point2D;
    const stub = DEFAULT_STYLE.portStubLength;
    const outputPorts = (node.properties.outputPorts as number) ?? 2;
    const height = getHeight(outputPorts);
    const left = x - WIDTH / 2;
    const right = x + WIDTH / 2;
    const top = y - height / 2;

    const line = (x1: number, y1: number, x2: number, y2: number): SvgPrimitive => ({
      kind: 'line',
      x1, y1, x2, y2,
      stroke: DEFAULT_STYLE.stroke,
      strokeWidth: DEFAULT_STYLE.strokeWidth,
    });

    // Input wire runs in to the center of the box, then branches to each
    // output. Output y positions match the layout stage's even spacing
    // along the bounds.
    const wires: SvgPrimitive[] = [
      line(left - stub, y, x, y),
    ];
    const spacing = height / (outputPorts + 1);
    for (let i = 0; i < outputPorts; i++) {
      const py = top + spacing * (i + 1);
      wires.push(line(x, y, right, py));
      wires.push(line(right, py, right + stub, py));
    }

    return [{
      kind: 'group',
      id: node.id,
      children: [
        {
          kind: 'rect',
          x: left,
          y: top,
          width: WIDTH,
          height,
          stroke: DEFAULT_STYLE.stroke,
          strokeWidth: DEFAULT_STYLE.strokeWidth,
          fill: 'none',
        },
        ...wires,
      ],
    }];
  },
};
