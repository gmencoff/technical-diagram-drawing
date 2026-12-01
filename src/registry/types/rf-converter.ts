import { ObjectTypeHandler } from '../object-type-handler.js';
import { AuthoringObject } from '../../types/authoring.js';
import { SceneGraphNode, Point2D } from '../../types/scene-graph.js';
import { SvgPrimitive } from '../../types/svg-primitives.js';
import { DEFAULT_STYLE } from '../../style-config.js';

// Data converters (A/D and D/A): a labeled rectangle merged with a sideways
// triangle on its right side, pointing in the direction of flow
// (left-to-right). Both converters share the same shape and differ only
// in their label.

const RECT_WIDTH = 30;
const HEIGHT = 24;
const TRIANGLE_WIDTH = 10;
const WIDTH = RECT_WIDTH + TRIANGLE_WIDTH;

function createConverterHandler(typeName: string, label: string): ObjectTypeHandler {
  return {
    typeName,

    properties: {},

    expand(obj: AuthoringObject): SceneGraphNode {
      const id = obj.id;
      return {
        id,
        type: obj.type,
        sourceObjectId: id,
        generatedBy: typeName,
        features: [
          { kind: 'anchor', path: `${id}.center`, sourceObjectId: id, generatedBy: typeName },
          { kind: 'port', path: `${id}.input`, role: 'input', sourceObjectId: id, generatedBy: typeName },
          { kind: 'port', path: `${id}.output`, role: 'output', sourceObjectId: id, generatedBy: typeName },
          { kind: 'metric', path: `${id}.bounds`, sourceObjectId: id, generatedBy: typeName, value: { width: WIDTH, height: HEIGHT } },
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

      const leftX = x - WIDTH / 2;
      const rectRightX = leftX + RECT_WIDTH;
      const rightX = x + WIDTH / 2;
      const topY = y - HEIGHT / 2;
      const bottomY = y + HEIGHT / 2;

      return [{
        kind: 'group',
        id: node.id,
        children: [
          {
            // Single outline so no line divides the rectangle and triangle
            kind: 'path',
            d: `M${leftX} ${topY} L${rectRightX} ${topY} L${rightX} ${y} L${rectRightX} ${bottomY} L${leftX} ${bottomY} Z`,
            stroke: DEFAULT_STYLE.stroke,
            strokeWidth: DEFAULT_STYLE.strokeWidth,
            fill: 'none',
          },
          {
            kind: 'text',
            x: leftX + RECT_WIDTH / 2,
            y: y + 4,
            content: label,
            fontSize: DEFAULT_STYLE.text.fontSize,
            fontFamily: DEFAULT_STYLE.text.fontFamily,
            fontWeight: DEFAULT_STYLE.text.fontWeight,
            fill: DEFAULT_STYLE.text.fill,
            textAnchor: 'middle',
          },
          {
            kind: 'line',
            x1: leftX - stub, y1: y,
            x2: leftX, y2: y,
            stroke: DEFAULT_STYLE.stroke,
            strokeWidth: DEFAULT_STYLE.strokeWidth,
          },
          {
            kind: 'line',
            x1: rightX, y1: y,
            x2: rightX + stub, y2: y,
            stroke: DEFAULT_STYLE.stroke,
            strokeWidth: DEFAULT_STYLE.strokeWidth,
          },
        ],
      }];
    },
  };
}

export const rfAdcHandler = createConverterHandler('rf.ADC', 'A/D');
export const rfDacHandler = createConverterHandler('rf.DAC', 'D/A');
