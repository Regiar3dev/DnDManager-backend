import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionEventService } from './event.service';
import { SessionLogService } from '../session-log/session-log.service';
import { DamageEffect } from './effects/DamageEffect';
import { HealingEffect } from './effects/HealingEffect';
import { XpEffect } from './effects/XpEffect';
import { LootEffect } from './effects/LootEffect';
import { CustomEffect } from './effects/CustomEffect';
import { InMemoryCharacters, InMemoryEvents, InMemoryLogs, InMemorySessions } from '../../test/fakes';

describe('SessionEventService (con repositorios en memoria)', () => {
  const publish = vi.fn();
  let characters: InMemoryCharacters, sessions: InMemorySessions, events: InMemoryEvents, logs: InMemoryLogs;
  let service: SessionEventService;
  let thorin: ReturnType<InMemoryCharacters['add']>, lyra: ReturnType<InMemoryCharacters['add']>, sessionId: string, pausedId: string;

  beforeEach(() => {
    publish.mockReset();
    characters = new InMemoryCharacters(); sessions = new InMemorySessions(); events = new InMemoryEvents(); logs = new InMemoryLogs();
    thorin = characters.add({ campaign: 'camp', name: 'Thorin' });
    lyra = characters.add({ campaign: 'camp', name: 'Lyra' });
    characters.add({ campaign: 'otra', name: 'Ajeno' });
    sessionId = sessions.add({ campaign: 'camp', status: 'ongoing' })._id;
    pausedId = sessions.add({ campaign: 'camp', status: 'paused' })._id;
    service = new SessionEventService(
      events, sessions as never, characters,
      { damage: new DamageEffect(), healing: new HealingEffect(), xp: new XpEffect(), loot: new LootEffect({ findBanned: async (_c, k) => k.filter((x) => x === 'prohibido') }), custom: new CustomEffect() },
      new SessionLogService(logs), { publish }
    );
  });

  it('aplica el daño, guarda el evento, deja una entrada de acción y lo difunde', async () => {
    const result = await service.registerEvent(sessionId, { type: 'damage', value: 12, characterIds: [thorin._id] });
    expect(characters.items.find((c) => c._id === thorin._id)?.stats.hp).toBe(8);
    expect(events.items).toHaveLength(1);
    expect(logs.items[0]).toMatchObject({ type: 'action', sourceEvent: result.event._id });
    expect(publish).toHaveBeenCalledWith(sessionId, expect.objectContaining({ event: expect.objectContaining({ type: 'damage' }) }));
  });
  it('aplica el evento a todo el grupo de la campaña y a nadie más', async () => {
    await service.registerEvent(sessionId, { type: 'xp', value: 50, allCharacters: true });
    expect(characters.items.filter((c) => c.xp === 50).map((c) => c.name).sort()).toEqual(['Lyra', 'Thorin']);
  });
  it('rechaza el evento si la sesión no está en curso', async () => {
    await expect(service.registerEvent(pausedId, { type: 'damage', value: 5, characterIds: [thorin._id] })).rejects.toThrow(/en curso/);
    expect(events.items).toHaveLength(0);
  });
  it('rechaza personajes de otra campaña', async () => {
    const ajeno = characters.items.find((c) => c.name === 'Ajeno')!;
    await expect(service.registerEvent(sessionId, { type: 'damage', value: 5, characterIds: [ajeno._id] })).rejects.toThrow(/no pertenece/);
  });
  it('un botín con ítems prohibidos no modifica nada ni se registra', async () => {
    await expect(service.registerEvent(sessionId, { type: 'loot', characterIds: [lyra._id], payload: { items: ['prohibido'] } })).rejects.toThrow(/prohibidos/);
    expect(characters.items.find((c) => c._id === lyra._id)?.equipment).toEqual([]);
    expect(events.items).toHaveLength(0);
    expect(logs.items).toHaveLength(0);
    expect(publish).not.toHaveBeenCalled();
  });
  it('un nuevo tipo de evento se agrega sin tocar a los existentes', async () => {
    const custom = new SessionEventService(events, sessions as never, characters, { damage: new DamageEffect(), healing: new HealingEffect(), xp: new XpEffect(), loot: new CustomEffect(), custom: new CustomEffect() }, new SessionLogService(logs), { publish });
    await expect(custom.registerEvent(sessionId, { type: 'custom', characterIds: [thorin._id], payload: { description: 'Se apaga la vela' } })).resolves.toBeDefined();
  });
});
