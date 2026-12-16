import type { ICampaignRepository } from '../modules/campaign/campaign.repository';
import type { Campaign } from '../modules/campaign/campaign.types';
import type { ICharacterRepository } from '../modules/character/character.repository';
import type { Character, CharacterWithOwner, NewCharacter } from '../modules/character/character.types';
import type { ISessionEventRepository, NewSessionEvent } from '../modules/event/event.repository';
import type { EventType, SessionEvent } from '../modules/event/event.types';
import type { ISessionLogRepository } from '../modules/session-log/session-log.repository';
import type { LogType, NewLogEntry, SessionLogEntry } from '../modules/session-log/session-log.types';
import type { ISessionRepository } from '../modules/session/session.repository';
import type { Session } from '../modules/session/session.types';
import type { IUserRepository } from '../modules/auth/user.repository';
import type { User } from '../modules/auth/user.types';

let counter = 0;
export const nextId = () => `id${++counter}`;

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

// Como una base de datos real: entrega copias, no los objetos almacenados.
export class InMemoryCampaigns implements ICampaignRepository {
  items: Campaign[] = [];
  private find(id: string) { return this.items.find((c) => c._id === id); }
  async findById(id: string) { const c = this.find(id); return c ? copy(c) : null; }
  async findByInviteCode(code: string) { const c = this.items.find((x) => x.inviteCode === code); return c ? copy(c) : null; }
  async findByDM(userId: string) { return copy(this.items.filter((c) => c.DM === userId)); }
  async findByPlayer(userId: string) { return copy(this.items.filter((c) => c.players.includes(userId))); }
  async create(data: { name: string; description: string; DM: string; inviteCode: string }) {
    const c: Campaign = { _id: nextId(), players: [], createdAt: '', updatedAt: '', ...data };
    this.items.push(c);
    return copy(c);
  }
  async update(id: string, patch: Partial<Campaign>) {
    const c = this.find(id);
    if (c) Object.assign(c, patch);
    return c ? copy(c) : null;
  }
  async addPlayer(campaignId: string, userId: string) { this.find(campaignId)?.players.push(userId); }
  async removePlayer(campaignId: string, userId: string) {
    const c = this.find(campaignId);
    if (c) c.players = c.players.filter((p) => p !== userId);
  }
  async delete(id: string) { this.items = this.items.filter((c) => c._id !== id); }
}

export class InMemoryUsers implements IUserRepository {
  items: User[] = [];
  add(displayName: string) {
    const u: User = { _id: nextId(), firebaseId: `ext-${displayName}`, email: `${displayName}@x.com`, displayName, role: ['user'] };
    this.items.push(u);
    return u;
  }
  async findById(id: string) { return this.items.find((u) => u._id === id) ?? null; }
  async findByExternalId(id: string) { return this.items.find((u) => u.firebaseId === id) ?? null; }
  async findByEmailWithSecret(email: string) { return this.items.find((u) => u.email === email) ?? null; }
  async findByIds(ids: string[]) { return this.items.filter((u) => ids.includes(u._id)); }
  async create(): Promise<User> { throw new Error('no usado en las pruebas'); }
}

export class InMemoryCharacters implements ICharacterRepository {
  items: Character[] = [];
  add(data: Partial<Character> & { campaign: string; name: string }): Character {
    const c: Character = {
      _id: nextId(), owner: 'owner', class: 'fighter', race: 'human', level: 1, xp: 0, armorClass: 10, skills: {}, equipment: [],
      background: '', notes: '',
      stats: { hp: 20, maxHp: 30, strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 },
      ...data,
    };
    this.items.push(c);
    return c;
  }
  async findById(id: string) { return this.items.find((c) => c._id === id) ?? null; }
  async findByIds(ids: string[]) { return this.items.filter((c) => ids.includes(c._id)); }
  async findByOwner(userId: string) { return this.items.filter((c) => c.owner === userId); }
  async findByCampaign(campaignId: string) { return this.items.filter((c) => c.campaign === campaignId); }
  async findByCampaignWithOwners(campaignId: string): Promise<CharacterWithOwner[]> {
    return (await this.findByCampaign(campaignId)).map((c) => ({ ...c, owner: { _id: c.owner, displayName: 'owner' } }));
  }
  async create(data: NewCharacter) { return this.add(data); }
  async update(id: string, patch: Partial<NewCharacter>) {
    const c = await this.findById(id);
    if (c) Object.assign(c, patch);
    return c;
  }
  async delete(id: string) { this.items = this.items.filter((c) => c._id !== id); }
  async deleteByCampaign(campaignId: string) { this.items = this.items.filter((c) => c.campaign !== campaignId); }
}

export class InMemorySessions implements Pick<ISessionRepository, 'findById'> {
  items: Session[] = [];
  add(data: Partial<Session> & { campaign: string }): Session {
    const s = {
      _id: nextId(), sessionNumber: 1, title: 'S', description: '', status: 'ongoing', coverPhoto: '', notesDM: '', notesPlayers: '',
      participants: [], dateProposals: [], dateConfirmed: false, createdAt: '', updatedAt: '', ...data,
    } as Session;
    this.items.push(s);
    return s;
  }
  async findById(id: string) { return this.items.find((s) => s._id === id) ?? null; }
}

export class InMemoryEvents implements ISessionEventRepository {
  items: SessionEvent[] = [];
  async save(event: NewSessionEvent) {
    const e = { ...event, _id: nextId(), createdAt: new Date().toISOString() } as SessionEvent;
    this.items.push(e);
    return e;
  }
  async findBySession(sessionId: string, type?: EventType) { return this.items.filter((e) => e.session === sessionId && (!type || e.type === type)); }
  async deleteBySessions() {}
}

export class InMemoryLogs implements ISessionLogRepository {
  items: SessionLogEntry[] = [];
  async save(entry: NewLogEntry) {
    const e = { ...entry, _id: nextId(), createdAt: new Date().toISOString() } as SessionLogEntry;
    this.items.push(e);
    return e;
  }
  async findBySession(sessionId: string, type?: LogType) { return this.items.filter((e) => e.session === sessionId && (!type || e.type === type)); }
  async deleteBySessions() {}
}
