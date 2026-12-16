import { SessionEventModel } from './event.model';
import { plain } from '../../shared/mongo';
import type { EventType, SessionEvent } from './event.types';

export type NewSessionEvent = Omit<SessionEvent, '_id' | 'createdAt'>;

// Interfaz: oculta el motor de persistencia (su secreto).
export interface ISessionEventRepository {
  save(event: NewSessionEvent): Promise<SessionEvent>;
  findBySession(sessionId: string, type?: EventType): Promise<SessionEvent[]>;
  deleteBySessions(sessionIds: string[]): Promise<void>;
}

export class MongoSessionEventRepository implements ISessionEventRepository {
  async save(event: NewSessionEvent) {
    return plain<SessionEvent>(await SessionEventModel.create(event as never));
  }
  async findBySession(sessionId: string, type?: EventType) {
    const filter = type ? { session: sessionId, type } : { session: sessionId };
    return (await SessionEventModel.find(filter).sort({ createdAt: 1 })).map((d) => plain<SessionEvent>(d));
  }
  async deleteBySessions(sessionIds: string[]) {
    await SessionEventModel.deleteMany({ session: { $in: sessionIds } });
  }
}
