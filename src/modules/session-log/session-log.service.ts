import type { ISessionLogRepository } from './session-log.repository';
import type { LogType, ManualLogType, SessionLogEntry } from './session-log.types';
import { DomainError } from '../../shared/errors';

export class SessionLogService {
  constructor(private readonly logs: ISessionLogRepository) {}

  // Entradas redactadas por el DM (combate o generales), incluidos los diálogos de NPC guardados.
  addSessionLog(sessionId: string, type: ManualLogType, message: string, characterIds: string[] = [], metadata?: Record<string, unknown>) {
    if (!message.trim()) throw new DomainError('El mensaje de la entrada es obligatorio');
    return this.logs.save({ session: sessionId, type, message: message.trim(), characters: characterIds, ...(metadata ? { metadata } : {}) });
  }

  getSessionLogs(sessionId: string, type?: LogType): Promise<SessionLogEntry[]> {
    return this.logs.findBySession(sessionId, type);
  }

  // Entrada automática: cada evento registrado deja una entrada de acción.
  logAction(sessionId: string, eventId: string, message: string, characterIds: string[]) {
    return this.logs.save({ session: sessionId, type: 'action', message, characters: characterIds, sourceEvent: eventId });
  }
}
