import { ObjectTypeHandler } from '../object-type-handler.js';
import { AuthoringObject } from '../../types/authoring.js';
import { SceneGraphNode, Point2D } from '../../types/scene-graph.js';
import { SvgPrimitive } from '../../types/svg-primitives.js';
import { PropertyDefinition, ExpressionPropertyDefinition, NumberPropertyDefinition, StringPropertyDefinition } from '../../types/property-definition.js';

const LABEL_GAP = 6;
const DEFAULT_FONT_SIZE = 11;

type Side = 'left' | 'right' | 'top' | 'bottom';

export const annotationBraceHandler: ObjectTypeHandler = {
  typeName: 'annotation.Brace',

  properties: {
    from: new ExpressionPropertyDefinition({
      required: true,
      shortDescription: 'Point at one end of the span to cover (Point2D expression)',
    }),
    to: new ExpressionPropertyDefinition({
      required: true,
      shortDescription: 'Point at the other end of the span to cover (Point2D expression)',
    }),
    side: new StringPropertyDefinition({
      required: false,
      default: 'left',
      allowedValues: ['left', 'right', 'top', 'bottom'],
      shortDescription: 'Side of the span the brace sits on; its tip points this way',
    }),
    offset: new NumberPropertyDefinition({
      required: false,
      default: 10,
      min: 0,
      shortDescription: 'Distance from the span to the back of the brace',
    }),
    padding: new NumberPropertyDefinition({
      required: false,
      default: 0,
      min: 0,
      shortDescription: 'Extra length added to both ends of the span',
    }),
    depth: new NumberPropertyDefinition({
      required: false,
      default: 10,
      min: 1,
      shortDescription: 'Distance from the back of the brace to its tip',
    }),
    label: new StringPropertyDefinition({
      required: false,
      shortDescription: 'Text placed beyond the tip (rotated for left/right braces)',
    }),
    fontSize: new NumberPropertyDefinition({
      required: false,
      shortDescription: 'Label font size',
    }),
    fontWeight: new StringPropertyDefinition({
      required: false,
      shortDescription: 'Label font weight (e.g. bold)',
    }),
    stroke: new StringPropertyDefinition({
      required: false,
      shortDescription: 'Brace stroke color',
    }),
  } satisfies Record<string, PropertyDefinition>,

  expand(obj: AuthoringObject): SceneGraphNode {
    const id = obj.id;
    return {
      id,
      type: obj.type,
      sourceObjectId: id,
      generatedBy: 'annotation.Brace',
      features: [
        { kind: 'anchor', path: `${id}.center`, sourceObjectId: id, generatedBy: 'annotation.Brace' },
      ],
      properties: {
        from: obj.from,
        to: obj.to,
        side: obj.side ?? 'left',
        offset: obj.offset ?? 10,
        depth: obj.depth ?? 10,
        padding: obj.padding ?? 0,
        label: obj.label,
        fontSize: obj.fontSize,
        fontWeight: obj.fontWeight,
        stroke: obj.stroke ?? '#666',
      },
    };
  },

  render(node: SceneGraphNode): SvgPrimitive[] {
    const from = node.properties.from as Point2D | undefined;
    const to = node.properties.to as Point2D | undefined;
    if (!from || !to) return [];

    const side = node.properties.side as Side;
    const offset = node.properties.offset as number;
    const depth = node.properties.depth as number;
    const vertical = side === 'left' || side === 'right';

    // Work in brace-local coordinates: u runs along the span, v runs from
    // the back of the brace toward its tip.
    const padding = node.properties.padding as number;
    const u1 = (vertical ? Math.min(from.y, to.y) : Math.min(from.x, to.x)) - padding;
    const u2 = (vertical ? Math.max(from.y, to.y) : Math.max(from.x, to.x)) + padding;
    const sign = side === 'left' || side === 'top' ? -1 : 1;
    const back = vertical
      ? (sign < 0 ? Math.min(from.x, to.x) : Math.max(from.x, to.x)) + sign * offset
      : (sign < 0 ? Math.min(from.y, to.y) : Math.max(from.y, to.y)) + sign * offset;
    const toWorld = (u: number, v: number): string => {
      const w = back + sign * v;
      return vertical ? `${w} ${u}` : `${u} ${w}`;
    };

    const um = (u1 + u2) / 2;
    const half = depth / 2;
    const q = Math.min(depth, (u2 - u1) / 4);
    const d = [
      `M${toWorld(u1, 0)}`,
      `Q${toWorld(u1, half)} ${toWorld(u1 + q, half)}`,
      `L${toWorld(um - q, half)}`,
      `Q${toWorld(um, half)} ${toWorld(um, depth)}`,
      `Q${toWorld(um, half)} ${toWorld(um + q, half)}`,
      `L${toWorld(u2 - q, half)}`,
      `Q${toWorld(u2, half)} ${toWorld(u2, 0)}`,
    ].join(' ');

    const primitives: SvgPrimitive[] = [{
      kind: 'path',
      d,
      stroke: node.properties.stroke as string,
      strokeWidth: 1.5,
      fill: 'none',
    }];

    const label = node.properties.label as string | undefined;
    if (label) {
      const fontSize = (node.properties.fontSize as number | undefined) ?? DEFAULT_FONT_SIZE;
      const tip = back + sign * depth;
      // Shift by roughly a cap height when the text extends away from its
      // baseline toward the tip side
      const baseline = tip + sign * LABEL_GAP + (sign > 0 ? fontSize * 0.8 : 0);
      const x = vertical ? baseline : um;
      const y = vertical ? um : baseline;
      primitives.push({
        kind: 'text',
        x,
        y,
        content: label,
        fontSize,
        fontWeight: node.properties.fontWeight as string | undefined,
        fill: '#333',
        textAnchor: 'middle',
        transform: vertical ? `rotate(-90, ${x}, ${y})` : undefined,
      });
    }

    return primitives;
  },
};
