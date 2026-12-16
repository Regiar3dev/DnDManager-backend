import { describe, expect, it } from 'vitest';
import { DamageEffect } from './DamageEffect';
import { HealingEffect } from './HealingEffect';
import { XpEffect } from './XpEffect';
import { LootEffect } from './LootEffect';
import { CustomEffect } from './CustomEffect';
import { InMemoryCharacters } from '../../../test/fakes';

const hero = (hp: number, maxHp = 30) => new InMemoryCharacters().add({ campaign: 'c', name: 'Thorin', stats: { hp, maxHp, strength: 10, dexterity: 10, constitution: 10, intelligence: 10, wisdom: 10, charisma: 10 } });
const ev = (type: any, value = 0, payload = {}) => ({ type, value, payload });

describe('IEventEffect', () => {
  it('el daño reduce los puntos de vida sin pasar de 0', () => {
    expect(new DamageEffect().apply(hero(20), ev('damage', 12)).stats.hp).toBe(8);
    expect(new DamageEffect().apply(hero(5), ev('damage', 12)).stats.hp).toBe(0);
  });
  it('la curación no supera el máximo', () => {
    expect(new HealingEffect().apply(hero(20), ev('healing', 5)).stats.hp).toBe(25);
    expect(new HealingEffect().apply(hero(28), ev('healing', 12)).stats.hp).toBe(30);
  });
  it('no modifica el personaje original', () => {
    const original = hero(20);
    new DamageEffect().apply(original, ev('damage', 12));
    expect(original.stats.hp).toBe(20);
  });
  it('la experiencia se suma', () => {
    expect(new XpEffect().apply(hero(10), ev('xp', 100)).xp).toBe(100);
  });
  it('rechaza valores que no son enteros positivos', async () => {
    await expect(new DamageEffect().validate('c', ev('damage', 0))).rejects.toThrow();
    await expect(new HealingEffect().validate('c', ev('healing', -3))).rejects.toThrow();
  });
  it('el evento personalizado no cambia estadísticas y exige descripción', async () => {
    const effect = new CustomEffect();
    const h = hero(20);
    expect(effect.apply(h)).toBe(h);
    await expect(effect.validate('c', ev('custom'))).rejects.toThrow();
    await expect(effect.validate('c', ev('custom', 0, { description: 'Un aullido' }))).resolves.toBeUndefined();
  });
  it('el botín rechaza ítems baneados y agrega los permitidos sin duplicar', async () => {
    const effect = new LootEffect({ findBanned: async (_c, keys) => keys.filter((k) => k === 'prohibido') });
    await expect(effect.validate('c', ev('loot', 0, { items: ['prohibido'] }))).rejects.toThrow(/prohibido/);
    await expect(effect.validate('c', ev('loot', 0, { items: [] }))).rejects.toThrow();
    const h = new InMemoryCharacters().add({ campaign: 'c', name: 'A', equipment: ['dagger'] });
    expect(effect.apply(h, ev('loot', 0, { items: ['dagger', 'rope'] })).equipment).toEqual(['dagger', 'rope']);
  });
});
