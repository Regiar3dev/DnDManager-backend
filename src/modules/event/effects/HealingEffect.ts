import type { IEventEffect } from './IEventEffect';
import type { EventInput } from '../event.types';
import type { Character } from '../../character/character.types';
import { assertPositiveAmount } from './DamageEffect';

export class HealingEffect implements IEventEffect {
  async validate(_campaignId: string, event: EventInput) {
    assertPositiveAmount(event, 'curación');
  }
  apply(character: Character, event: EventInput): Character {
    return { ...character, stats: { ...character.stats, hp: Math.min(character.stats.maxHp, character.stats.hp + event.value) } };
  }
  describe(before: Character, after: Character, event: EventInput) {
    return `${before.name} recibe ${event.value} de curación (PV ${before.stats.hp} → ${after.stats.hp})`;
  }
}
