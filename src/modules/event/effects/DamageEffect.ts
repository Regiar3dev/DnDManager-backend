import type { IEventEffect } from './IEventEffect';
import type { EventInput } from '../event.types';
import type { Character } from '../../character/character.types';
import { DomainError } from '../../../shared/errors';

export function assertPositiveAmount(event: EventInput, what: string) {
  if (!Number.isInteger(event.value) || event.value <= 0) throw new DomainError(`El valor de ${what} debe ser un entero mayor que 0`);
}

// Los puntos de vida se mantienen entre 0 y el máximo.
export class DamageEffect implements IEventEffect {
  async validate(_campaignId: string, event: EventInput) {
    assertPositiveAmount(event, 'daño');
  }
  apply(character: Character, event: EventInput): Character {
    return { ...character, stats: { ...character.stats, hp: Math.max(0, character.stats.hp - event.value) } };
  }
  describe(before: Character, after: Character, event: EventInput) {
    return `${before.name} recibe ${event.value} de daño (PV ${before.stats.hp} → ${after.stats.hp})`;
  }
}
