import { ActionEntryModel, CombatEntryModel, GeneralEntryModel, SessionLogEntryModel } from './session-log.model';
import { plain } from '../../shared/mongo';
import type { LogType, NewLogEntry, SessionLogEntry } from './session-log.types';

// Interfaz: oculta el motor de persistencia (su secreto).
export interface ISessionLogRepository {
  save(entry: NewLogEntry): Promise<SessionLogEntry>;
  findBySession(sessionId: string, type?: LogType): Promise<SessionLogEntry[]>;
  deleteBySessions(sessionIds: string[]): Promise<void>;
}

export class MongoSessionLogRepository implements ISessionLogRepository {
  async save(entry: NewLogEntry) {
    const { type, ...data } = entry;
    const doc =
      type === 'action' ? await ActionEntryModel.create(data as never)
      : type === 'combat' ? await CombatEntryModel.create(data as never)
      : await GeneralEntryModel.create(data as never);
    return plain<SessionLogEntry>(doc);
  }
  async findBySession(sessionId: string, type?: LogType) {
    const filter = type ? { session: sessionId, type } : { session: sessionId };
    return (await SessionLogEntryModel.find(filter).sort({ createdAt: 1 })).map((d) => plain<SessionLogEntry>(d));
  }
  async deleteBySessions(sessionIds: string[]) {
    await SessionLogEntryModel.deleteMany({ session: { $in: sessionIds } });
  }
}
