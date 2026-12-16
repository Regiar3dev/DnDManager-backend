import type { IEventEffect } from './IEventEffect';
import type { EventInput } from '../event.types';
import type { Character } from '../../character/character.types';
import { DomainError, UnprocessableError } from '../../../shared/errors';

// Puerto hacia el RuleSet de la campaña: el botín rechaza los ítems prohibidos.
export interface IBannedItemsLookup {
  findBanned(campaignId: string, itemKeys: string[]): Promise<string[]>;
}

const itemsOf = (event: EventInput): string[] =>
  Array.isArray(event.payload.items) ? (event.payload.items as unknown[]).filter((i): i is string => typeof i === 'string' && i.trim() !== '') : [];

export class LootEffect implements IEventEffect {
  constructor(private readonly ruleSet: IBannedItemsLookup) {}

  async validate(campaignId: string, event: EventInput) {
    const items = itemsOf(event);
    if (items.length === 0) throw new DomainError('El botín debe incluir al menos un ítem');
    const banned = await this.ruleSet.findBanned(campaignId, items);
    if (banned.length) throw new UnprocessableError(`Ítems prohibidos en esta campaña: ${banned.join(', ')}`);
  }
  apply(character: Character, event: EventInput): Character {
    return { ...character, equipment: [...new Set([...character.equipment, ...itemsOf(event)])] };
  }
  describe(before: Character, _after: Character, event: EventInput) {
    return `${before.name} recibe botín: ${itemsOf(event).join(', ')}`;
  }
}
