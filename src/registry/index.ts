import { ObjectTypeHandler, HandlerLookup } from './object-type-handler.js';
import { antennaElementHandler } from './types/antenna-element.js';
import { annotationCircleHandler } from './types/annotation-circle.js';
import { annotationRectangleHandler } from './types/annotation-rectangle.js';
import { annotationBraceHandler } from './types/annotation-brace.js';
import { annotationTextHandler } from './types/annotation-text.js';
import { rfBlockHandler } from './types/rf-block.js';
import { rfPhaseShifterHandler } from './types/rf-phase-shifter.js';
import { rfAttenuatorHandler } from './types/rf-attenuator.js';
import { rfCombinerHandler } from './types/rf-combiner.js';
import { rfSplitterHandler } from './types/rf-splitter.js';
import { rfWireHandler } from './types/rf-wire.js';
import { rfAdcHandler, rfDacHandler } from './types/rf-converter.js';
import { rfLnaHandler } from './types/rf-lna.js';
import { rfTimeDelayHandler } from './types/rf-time-delay.js';
import { antennaDualPolElementHandler } from './types/antenna-dual-pol-element.js';
import { rfSignalGeneratorHandler } from './types/rf-signal-generator.js';
import { rfSeriesChainHandler } from './types/rf-series-chain.js';
import { rfParallelChainHandler } from './types/rf-parallel-chain.js';
import { layoutGroupHandler } from './types/layout-group.js';

export class ObjectRegistry implements HandlerLookup {
  private handlers = new Map<string, ObjectTypeHandler>();

  register(handler: ObjectTypeHandler): void {
    this.handlers.set(handler.typeName, handler);
  }

  lookup(typeName: string): ObjectTypeHandler | undefined {
    return this.handlers.get(typeName);
  }

  has(typeName: string): boolean {
    return this.handlers.has(typeName);
  }
}

export function createDefaultRegistry(): ObjectRegistry {
  const registry = new ObjectRegistry();
  registry.register(antennaElementHandler);
  registry.register(annotationCircleHandler);
  registry.register(annotationRectangleHandler);
  registry.register(annotationBraceHandler);
  registry.register(annotationTextHandler);
  registry.register(rfBlockHandler);
  registry.register(rfPhaseShifterHandler);
  registry.register(rfAttenuatorHandler);
  registry.register(rfCombinerHandler);
  registry.register(rfSplitterHandler);
  registry.register(rfWireHandler);
  registry.register(rfAdcHandler);
  registry.register(rfDacHandler);
  registry.register(rfLnaHandler);
  registry.register(rfTimeDelayHandler);
  registry.register(antennaDualPolElementHandler);
  registry.register(rfSignalGeneratorHandler);
  registry.register(rfSeriesChainHandler);
  registry.register(rfParallelChainHandler);
  registry.register(layoutGroupHandler);
  return registry;
}
