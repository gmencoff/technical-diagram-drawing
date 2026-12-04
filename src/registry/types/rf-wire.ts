import { ObjectTypeHandler } from '../object-type-handler.js';
import { AuthoringObject } from '../../types/authoring.js';
import { SceneGraphNode, Point2D } from '../../types/scene-graph.js';
import { SvgPrimitive } from '../../types/svg-primitives.js';
import { DEFAULT_STYLE } from '../../style-config.js';

// Matches rf.Splitter so a wire and a splitter stacked in a column align
const WIDTH = 30;

export const rfWireHandler: ObjectTypeHandler = {
  typeName: 'rf.Wire',

  properties: {},

  expand(obj: AuthoringObject): SceneGraphNode {
    const id = obj.id;
    return {
      id,
      type: obj.type,
      sourceObjectId: id,
      generatedBy: 'rf.Wire',
      features: [
        { kind: 'anchor', path: `${id}.center`, sourceObjectId: id, generatedBy: 'rf.Wire' },
        { kind: 'port', path: `${id}.input`, role: 'input', sourceObjectId: id, generatedBy: 'rf.Wire' },
        { kind: 'port', path: `${id}.output`, role: 'output', sourceObjectId: id, generatedBy: 'rf.Wire' },
        { kind: 'metric', path: `${id}.bounds`, sourceObjectId: id, generatedBy: 'rf.Wire', value: { width: WIDTH, height: 0 } },
      ],
      properties: {},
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

    // A straight pass-through line spanning the bounds plus both port stubs
    return [{
      kind: 'group',
      id: node.id,
      children: [{
        kind: 'line',
        x1: x - WIDTH / 2 - stub, y1: y,
        x2: x + WIDTH / 2 + stub, y2: y,
        stroke: DEFAULT_STYLE.stroke,
        strokeWidth: DEFAULT_STYLE.strokeWidth,
      }],
    }];
  },
};
