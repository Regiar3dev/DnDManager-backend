import type { Character } from '../character/character.types';
import type { SessionLogEntry } from '../session-log/session-log.types';

export type EventType = 'damage' | 'healing' | 'xp' | 'loot' | 'custom';

export interface SessionEvent {
  _id: string;
  session: string;
  type: EventType;
  value: number;
  payload: Record<string, unknown>;
  characters: string[];
  createdAt: string;
}

// Datos de un evento antes de aplicarlo a un personaje.
export interface EventInput {
  type: EventType;
  value: number;
  payload: Record<string, unknown>;
}

export interface RegisterEventRequest {
  type: EventType;
  value?: number;
  characterIds?: string[];
  allCharacters?: boolean;
  payload?: Record<string, unknown>;
}

export interface EventResult {
  event: SessionEvent;
  characters: Character[];
  log: SessionLogEntry;
}
