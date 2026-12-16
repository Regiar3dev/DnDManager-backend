import type { IRuleSetProvider } from './IRuleSetProvider';
import type { CatalogEntry, ItemStats, RuleOverride, TargetType } from '../ruleset.types';

const isEquipment = (type: TargetType) => type === 'item' || type === 'weapon';

// Decorator: aplica los overrides de la campaña (ban y modify_stat) sobre la respuesta del proveedor base,
// sin modificarlo. Si no hay override aplicable, delega de forma transparente.
export class CampaignRuleSetDecorator implements IRuleSetProvider {
  constructor(private readonly wrapped: IRuleSetProvider, private readonly overrides: RuleOverride[]) {}

  async getItem(key: string) {
    return this.decorate('item', await this.wrapped.getItem(key));
  }
  async getSpell(key: string) {
    return this.decorate('spell', await this.wrapped.getSpell(key));
  }
  async getWeapon(key: string) {
    return this.decorate('weapon', await this.wrapped.getWeapon(key));
  }
  getMonster(key: string) {
    return this.wrapped.getMonster(key);
  }

  async list(targetType: TargetType): Promise<CatalogEntry[]> {
    const entries = await this.wrapped.list(targetType);
    const bannedByCategory = await this.membersOfBannedCategories(targetType);
    return entries.map((entry) => {
      const direct = this.find(targetType, entry.key);
      const flagged: CatalogEntry = { ...entry };
      if (direct) flagged.overrideId = direct._id;
      if (direct?.overrideType === 'modify_stat') flagged.modified = true;
      if (direct?.overrideType === 'ban' || bannedByCategory.has(entry.key)) flagged.banned = true;
      return flagged;
    });
  }

  listCategory(categoryKey: string) {
    return this.wrapped.listCategory(categoryKey);
  }

  async isBanned(targetType: TargetType, key: string): Promise<boolean> {
    if (this.find(targetType, key)?.overrideType === 'ban') return true;
    if (targetType === 'category') return false;
    if (targetType === 'spell') return this.hasBan('category', 'spells');
    // Un ítem o arma también queda prohibido si su categoría lo está.
    const categoryBans = this.overrides.filter((o) => o.targetType === 'category' && o.overrideType === 'ban');
    if (categoryBans.length === 0) return false;
    const item = await this.wrapped.getItem(key);
    return categoryBans.some((o) => o.targetKey === item.category);
  }

  private async decorate(type: TargetType, item: ItemStats): Promise<ItemStats> {
    const override = this.find(type, item.key);
    const result: ItemStats = { ...item, stats: { ...item.stats } };
    if (override?.overrideType === 'modify_stat') {
      result.stats = { ...result.stats, ...override.newStats };
      result.modified = true;
    }
    if (await this.isBanned(type, item.key)) result.banned = true;
    return result;
  }

  private find(type: TargetType, key: string) {
    return this.overrides.find((o) => o.targetKey === key && (o.targetType === type || (isEquipment(type) && isEquipment(o.targetType))));
  }

  private hasBan(type: TargetType, key: string) {
    return this.overrides.some((o) => o.targetType === type && o.targetKey === key && o.overrideType === 'ban');
  }

  private async membersOfBannedCategories(targetType: TargetType): Promise<Set<string>> {
    if (targetType === 'category') return new Set();
    const banned = new Set<string>();
    if (targetType === 'spell') {
      return this.hasBan('category', 'spells') ? new Set((await this.wrapped.list('spell')).map((e) => e.key)) : banned;
    }
    for (const o of this.overrides.filter((x) => x.targetType === 'category' && x.overrideType === 'ban' && x.targetKey !== 'spells')) {
      (await this.wrapped.listCategory(o.targetKey)).forEach((e) => banned.add(e.key));
    }
    return banned;
  }
}
