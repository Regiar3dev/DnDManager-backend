import { describe, expect, it } from 'vitest';
import { CampaignRuleSetDecorator } from './CampaignRuleSetDecorator';
import { RuleSetProviderFactory } from './RuleSetProviderFactory';
import type { IRuleSetProvider } from './IRuleSetProvider';
import type { CatalogEntry, ItemStats, RuleOverride } from '../ruleset.types';

const items: Record<string, ItemStats> = {
  dagger: { key: 'dagger', name: 'Dagger', category: 'weapon', stats: { damage_dice: '1d4' } },
  'chain-mail': { key: 'chain-mail', name: 'Chain Mail', category: 'armor', stats: { armor_class: 16 } },
  fireball: { key: 'fireball', name: 'Fireball', category: 'spells', stats: { level: 3 } },
};
const entry = (key: string, type: CatalogEntry['type']): CatalogEntry => ({ key, name: key, type });

// Strategy base de prueba: un catálogo fijo en memoria.
const base: IRuleSetProvider = {
  getItem: async (k) => items[k]!,
  getSpell: async (k) => items[k]!,
  getWeapon: async (k) => items[k]!,
  getMonster: async (k) => items[k]!,
  list: async (t) => (t === 'spell' ? [entry('fireball', 'spell')] : [entry('dagger', t), entry('chain-mail', t)]),
  listCategory: async (c) => (c === 'armor' ? [entry('chain-mail', 'item')] : c === 'spells' ? [entry('fireball', 'spell')] : [entry('dagger', 'item')]),
  isBanned: async () => false,
};
const ov = (o: Partial<RuleOverride> & Pick<RuleOverride, 'targetType' | 'targetKey' | 'overrideType'>): RuleOverride => ({ _id: `${o.targetKey}-ov`, ...o } as RuleOverride);

describe('CampaignRuleSetDecorator', () => {
  it('sin overrides delega de forma transparente', async () => {
    const d = new CampaignRuleSetDecorator(base, []);
    expect((await d.getItem('dagger')).stats).toEqual({ damage_dice: '1d4' });
    expect(await d.isBanned('item', 'dagger')).toBe(false);
  });
  it('modify_stat reemplaza solo los valores indicados y no altera al proveedor base', async () => {
    const d = new CampaignRuleSetDecorator(base, [ov({ targetType: 'weapon', targetKey: 'dagger', overrideType: 'modify_stat', newStats: { damage_dice: '1d6' } } as any)]);
    const result = await d.getItem('dagger');
    expect(result.stats.damage_dice).toBe('1d6');
    expect(result.modified).toBe(true);
    expect((await base.getItem('dagger')).stats.damage_dice).toBe('1d4');
  });
  it('un ban directo marca el ítem como prohibido', async () => {
    const d = new CampaignRuleSetDecorator(base, [ov({ targetType: 'item', targetKey: 'dagger', overrideType: 'ban' })]);
    expect(await d.isBanned('weapon', 'dagger')).toBe(true);
    expect((await d.getItem('dagger')).banned).toBe(true);
  });
  it('banear una categoría prohíbe todos sus ítems', async () => {
    const d = new CampaignRuleSetDecorator(base, [ov({ targetType: 'category', targetKey: 'armor', overrideType: 'ban' })]);
    expect(await d.isBanned('item', 'chain-mail')).toBe(true);
    expect(await d.isBanned('item', 'dagger')).toBe(false);
    const listed = await d.list('item');
    expect(listed.find((e) => e.key === 'chain-mail')?.banned).toBe(true);
    expect(listed.find((e) => e.key === 'dagger')?.banned).toBeUndefined();
  });
  it('banear la categoría de magia prohíbe todos los hechizos', async () => {
    const d = new CampaignRuleSetDecorator(base, [ov({ targetType: 'category', targetKey: 'spells', overrideType: 'ban' })]);
    expect(await d.isBanned('spell', 'fireball')).toBe(true);
    expect((await d.list('spell'))[0]?.banned).toBe(true);
  });
});

describe('RuleSetProviderFactory', () => {
  const factory = new RuleSetProviderFactory({ get: async () => ({}) as never });
  it('elige la Strategy según el tipo de fuente del sistema de reglas', () => {
    expect(factory.createFor({ _id: '1', name: 'D&D 5e', slug: 'dnd5e', sourceType: 'dnd5eapi' })).toBeDefined();
  });
  it('rechaza un sistema que todavía no está soportado', () => {
    expect(() => factory.createFor({ _id: '2', name: 'Cyberpunk', slug: 'cp', sourceType: 'cyberpunk' })).toThrow(/no está soportado/);
  });
  it('un sistema nuevo se agrega registrando su proveedor, sin tocar el resto', () => {
    factory.register('cyberpunk', () => base);
    expect(factory.createFor({ _id: '2', name: 'Cyberpunk', slug: 'cp', sourceType: 'cyberpunk' })).toBe(base);
  });
});
