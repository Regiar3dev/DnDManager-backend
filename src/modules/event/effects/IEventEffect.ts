import type { Character } from '../../character/character.types';
import type { EventInput } from '../event.types';

// Strategy: oculta cómo cada tipo de evento modifica al personaje (su secreto).
// Agregar un tipo de evento nuevo no modifica a los existentes.
export interface IEventEffect {
  // Rechaza el evento antes de modificar nada (valores inválidos, ítems prohibidos).
  validate(campaignId: string, event: EventInput): Promise<void>;
  // Devuelve el estado nuevo del personaje sin modificar el original.
  apply(character: Character, event: EventInput): Character;
  // Texto de la entrada automática de la bitácora.
  describe(before: Character, after: Character, event: EventInput): string;
}
