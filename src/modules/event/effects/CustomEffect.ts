import type { IEventEffect } from './IEventEffect';
import type { EventInput } from '../event.types';
import type { Character } from '../../character/character.types';
import { DomainError } from '../../../shared/errors';

const descriptionOf = (event: EventInput) => (typeof event.payload.description === 'string' ? event.payload.description.trim() : '');

// El evento personalizado no modifica estadísticas: solo deja constancia en el historial.
export class CustomEffect implements IEventEffect {
  async validate(_campaignId: string, event: EventInput) {
    if (!descriptionOf(event)) throw new DomainError('El evento personalizado necesita una descripción');
  }
  apply(character: Character): Character {
    return character;
  }
  describe(before: Character, _after: Character, event: EventInput) {
    return `${before.name}: ${descriptionOf(event)}`;
  }
}
