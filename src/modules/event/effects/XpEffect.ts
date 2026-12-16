import type { IEventEffect } from './IEventEffect';
import type { EventInput } from '../event.types';
import type { Character } from '../../character/character.types';
import { assertPositiveAmount } from './DamageEffect';

export class XpEffect implements IEventEffect {
  async validate(_campaignId: string, event: EventInput) {
    assertPositiveAmount(event, 'experiencia');
  }
  apply(character: Character, event: EventInput): Character {
    return { ...character, xp: character.xp + event.value };
  }
  describe(before: Character, after: Character, event: EventInput) {
    return `${before.name} gana ${event.value} de experiencia (XP ${before.xp} → ${after.xp})`;
  }
}
