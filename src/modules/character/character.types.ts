export interface CharacterStats {
  hp: number;
  maxHp: number;
  ac?: number;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
}

export interface Character {
  _id: string;
  campaign: string;
  owner: string;
  name: string;
  class: string;
  race: string;
  level: number;
  xp: number;
  stats: CharacterStats;
  armorClass: number;
  skills: Record<string, number>;
  equipment: string[];
  background: string;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

// Con el propietario resuelto (para mostrar el nombre del jugador).
export type CharacterWithOwner = Omit<Character, 'owner'> & { owner: { _id: string; displayName: string } };

export type NewCharacter = Omit<Character, '_id' | 'createdAt' | 'updatedAt'>;
