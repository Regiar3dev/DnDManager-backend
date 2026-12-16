import { describe, expect, it } from 'vitest';
import { CampaignRuleSetDecorator } from './CampaignRuleSetDecorator';
import type { IRuleSetProvider } from './IRuleSetProvider';
import type { ItemStats, RuleOverride } from '../ruleset.types';

const catalog: Record<string, ItemStats> = {
  dagger: { key: 'dagger', name: 'Dagger', category: 'weapon', stats: {} },
  'chain-mail': { key: 'chain-mail', name: 'Chain Mail', category: 'armor', stats: {} },
};
const base = { getItem: async (k: string) => catalog[k]! } as unknown as IRuleSetProvider;
const ban = (targetType: RuleOverride['targetType'], targetKey: string): RuleOverride => ({ _id: `${targetKey}-ov`, targetType, targetKey, overrideType: 'ban' });
const mod = (targetType: RuleOverride['targetType'], targetKey: string): RuleOverride =>
  ({ _id: `${targetKey}-mod`, targetType, targetKey, overrideType: 'modify_stat', newStats: { x: 1 } });
const isBanned = (overrides: RuleOverride[], type: RuleOverride['targetType'], key: string) =>
  new CampaignRuleSetDecorator(base, overrides).isBanned(type, key);

// Unidad: CampaignRuleSetDecorator.isBanned. Criterio: cobertura de ramas (100 %).
describe('CampaignRuleSetDecorator.isBanned (testing estructural)', () => {
  it('TEST-RSD-01 normal: ban directo sobre el ítem', async () => {
    expect(await isBanned([ban('item', 'dagger')], 'item', 'dagger')).toBe(true);
  });
  it('TEST-RSD-02 normal: sin overrides el ítem está permitido', async () => {
    expect(await isBanned([], 'item', 'dagger')).toBe(false);
  });
  it('TEST-RSD-03 normal: un ítem de una categoría baneada queda prohibido', async () => {
    expect(await isBanned([ban('category', 'armor')], 'item', 'chain-mail')).toBe(true);
  });
  it('TEST-RSD-04 límite: un ítem de otra categoría no queda prohibido', async () => {
    expect(await isBanned([ban('category', 'armor')], 'item', 'dagger')).toBe(false);
  });
  it('TEST-RSD-05 límite: un arma y un ítem comparten clave (ban de tipo equipo)', async () => {
    expect(await isBanned([ban('weapon', 'dagger')], 'item', 'dagger')).toBe(true);
  });
  it('TEST-RSD-06 límite: banear la categoría de magia prohíbe los hechizos', async () => {
    expect(await isBanned([ban('category', 'spells')], 'spell', 'fireball')).toBe(true);
  });
  it('TEST-RSD-07 límite: sin ban de magia un hechizo está permitido', async () => {
    expect(await isBanned([ban('category', 'armor')], 'spell', 'fireball')).toBe(false);
  });
  it('TEST-RSD-08 límite: consultar una categoría sin ban directo devuelve falso', async () => {
    expect(await isBanned([ban('category', 'armor')], 'category', 'weapon')).toBe(false);
  });
  it('TEST-RSD-09 falla: modificar estadísticas no equivale a prohibir', async () => {
    expect(await isBanned([mod('item', 'dagger')], 'item', 'dagger')).toBe(false);
  });
});
