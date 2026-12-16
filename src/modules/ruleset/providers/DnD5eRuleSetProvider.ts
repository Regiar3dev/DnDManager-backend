import type { IRuleSetProvider } from './IRuleSetProvider';
import type { IDnD5eApiClient } from './DnD5eApiClient';
import type { CatalogEntry, ItemStats, StatBlock, TargetType } from '../ruleset.types';
import { NotFoundError } from '../../../shared/errors';

type ApiList = { results?: Array<{ index: string; name: string }>; equipment?: Array<{ index: string; name: string }> };
type Raw = Record<string, any>;

const SPELLS_CATEGORY: CatalogEntry = { key: 'spells', name: 'Hechizos (magia)', type: 'category' };

// Strategy concreta: delega en la API pública de D&D 5e.
export class DnD5eRuleSetProvider implements IRuleSetProvider {
  constructor(private readonly api: IDnD5eApiClient) {}

  async getItem(key: string): Promise<ItemStats> {
    const raw = await this.api.get<Raw>(`/equipment/${encodeURIComponent(key)}`);
    const stats: StatBlock = {};
    this.put(stats, 'cost', raw.cost ? `${raw.cost.quantity} ${raw.cost.unit}` : undefined);
    this.put(stats, 'weight', raw.weight);
    this.put(stats, 'armor_class', raw.armor_class?.base);
    this.put(stats, 'damage_dice', raw.damage?.damage_dice);
    this.put(stats, 'damage_type', raw.damage?.damage_type?.name);
    this.put(stats, 'range', raw.range?.normal);
    this.put(stats, 'weapon_category', raw.weapon_category);
    return { key: raw.index, name: raw.name, category: raw.equipment_category?.index ?? 'item', stats };
  }

  async getSpell(key: string): Promise<ItemStats> {
    const raw = await this.api.get<Raw>(`/spells/${encodeURIComponent(key)}`);
    const stats: StatBlock = {};
    this.put(stats, 'level', raw.level);
    this.put(stats, 'school', raw.school?.name);
    this.put(stats, 'range', raw.range);
    this.put(stats, 'duration', raw.duration);
    this.put(stats, 'casting_time', raw.casting_time);
    this.put(stats, 'concentration', raw.concentration);
    return { key: raw.index, name: raw.name, category: 'spells', stats };
  }

  async getWeapon(key: string): Promise<ItemStats> {
    const item = await this.getItem(key);
    if (item.category !== 'weapon') throw new NotFoundError('El ítem no es un arma del catálogo');
    return item;
  }

  async getMonster(key: string): Promise<ItemStats> {
    const raw = await this.api.get<Raw>(`/monsters/${encodeURIComponent(key)}`);
    const stats: StatBlock = {};
    this.put(stats, 'hit_points', raw.hit_points);
    this.put(stats, 'armor_class', raw.armor_class?.[0]?.value);
    this.put(stats, 'challenge_rating', raw.challenge_rating);
    this.put(stats, 'type', raw.type);
    return { key: raw.index, name: raw.name, category: 'monster', stats };
  }

  async list(targetType: TargetType): Promise<CatalogEntry[]> {
    switch (targetType) {
      case 'item':
        return this.entries(await this.api.get<ApiList>('/equipment'), 'item');
      case 'weapon':
        return this.listCategory('weapon').then((entries) => entries.map((e) => ({ ...e, type: 'weapon' as const })));
      case 'spell':
        return this.entries(await this.api.get<ApiList>('/spells'), 'spell');
      case 'category': {
        const categories = this.entries(await this.api.get<ApiList>('/equipment-categories'), 'category');
        return [...categories, SPELLS_CATEGORY];
      }
    }
  }

  async listCategory(categoryKey: string): Promise<CatalogEntry[]> {
    if (categoryKey === SPELLS_CATEGORY.key) return this.list('spell');
    const raw = await this.api.get<ApiList>(`/equipment-categories/${encodeURIComponent(categoryKey)}`);
    return this.entries(raw, 'item');
  }

  // El catálogo base no tiene prohibiciones: las agrega el Decorator de la campaña.
  async isBanned(): Promise<boolean> {
    return false;
  }

  private entries(raw: ApiList, type: TargetType): CatalogEntry[] {
    return (raw.results ?? raw.equipment ?? []).map((e) => ({ key: e.index, name: e.name, type }));
  }

  private put(stats: StatBlock, key: string, value: unknown) {
    if (value !== undefined && value !== null && typeof value !== 'object') stats[key] = value as string | number | boolean;
  }
}
