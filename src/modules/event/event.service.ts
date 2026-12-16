import type { ISessionEventRepository } from './event.repository';
import type { IEventEffect } from './effects/IEventEffect';
import type { IEventPublisher } from './event.publisher';
import type { ISessionRepository } from '../session/session.repository';
import type { ICharacterRepository } from '../character/character.repository';
import type { SessionLogService } from '../session-log/session-log.service';
import type { Character } from '../character/character.types';
import type { EventResult, EventType, RegisterEventRequest, SessionEvent } from './event.types';
import { ConflictError, DomainError, NotFoundError, UnprocessableError } from '../../shared/errors';

export class SessionEventService {
  constructor(
    private readonly events: ISessionEventRepository,
    private readonly sessions: ISessionRepository,
    private readonly characters: ICharacterRepository,
    private readonly effects: Record<EventType, IEventEffect>,
    private readonly logs: SessionLogService,
    private readonly publisher: IEventPublisher
  ) {}

  async registerEvent(sessionId: string, request: RegisterEventRequest): Promise<EventResult> {
    const session = await this.sessions.findById(sessionId);
    if (!session) throw new NotFoundError('La sesión no existe');
    if (session.status !== 'ongoing') throw new ConflictError('La sesión debe estar en curso para registrar eventos');

    const input = { type: request.type, value: request.value ?? 0, payload: request.payload ?? {} };
    const effect = this.effectFor(input.type);
    const targets = await this.resolveTargets(session.campaign, request);

    // Primero se valida todo; solo después se modifica algo.
    await effect.validate(session.campaign, input);
    const updated = targets.map((before) => ({ before, after: effect.apply(before, input) }));

    for (const { before, after } of updated) {
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        await this.characters.update(before._id, { stats: after.stats, xp: after.xp, equipment: after.equipment });
      }
    }
    const characterIds = targets.map((c) => c._id);
    const event = await this.events.save({ session: sessionId, type: input.type, value: input.value, payload: input.payload, characters: characterIds });
    const message = updated.map(({ before, after }) => effect.describe(before, after, input)).join('; ');
    const log = await this.logs.logAction(sessionId, event._id, message, characterIds);

    const result: EventResult = { event, characters: updated.map((u) => u.after), log };
    this.publisher.publish(sessionId, result);
    return result;
  }

  getEventsBySession(sessionId: string, type?: EventType): Promise<SessionEvent[]> {
    return this.events.findBySession(sessionId, type);
  }

  private effectFor(type: EventType): IEventEffect {
    const effect = this.effects[type];
    if (!effect) throw new DomainError(`Tipo de evento desconocido: ${type}`);
    return effect;
  }

  private async resolveTargets(campaignId: string, request: RegisterEventRequest): Promise<Character[]> {
    const inCampaign = await this.characters.findByCampaign(campaignId);
    const targets = request.allCharacters ? inCampaign : inCampaign.filter((c) => request.characterIds?.includes(c._id));
    if (!request.allCharacters && targets.length !== new Set(request.characterIds ?? []).size) {
      throw new UnprocessableError('Algún personaje no pertenece a la campaña');
    }
    if (targets.length === 0) throw new UnprocessableError('El evento debe afectar al menos a un personaje');
    return targets;
  }
}
