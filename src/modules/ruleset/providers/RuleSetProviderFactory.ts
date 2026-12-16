import type { IRuleSetProvider } from './IRuleSetProvider';
import type { IDnD5eApiClient } from './DnD5eApiClient';
import { DnD5eRuleSetProvider } from './DnD5eRuleSetProvider';
import type { RuleSystem } from '../ruleset.types';
import { UnprocessableError } from '../../../shared/errors';

type ProviderBuilder = (system: RuleSystem) => IRuleSetProvider;

// Factory: elige la Strategy concreta según el sistema de reglas asignado a la campaña.
// Para soportar un sistema nuevo se registra su constructor; el resto del código no cambia.
export class RuleSetProviderFactory {
  private readonly builders = new Map<string, ProviderBuilder>();

  constructor(dnd5eApi: IDnD5eApiClient) {
    this.register('dnd5eapi', () => new DnD5eRuleSetProvider(dnd5eApi));
  }

  register(sourceType: string, builder: ProviderBuilder) {
    this.builders.set(sourceType, builder);
    return this;
  }

  createFor(system: RuleSystem): IRuleSetProvider {
    const builder = this.builders.get(system.sourceType);
    if (!builder) throw new UnprocessableError(`El sistema de reglas "${system.name}" todavía no está soportado`);
    return builder(system);
  }
}
