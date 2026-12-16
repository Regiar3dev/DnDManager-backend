import type { IRuleSetRepository, IRuleSystemRepository } from './ruleset.repository';
import type { IRuleSetProvider } from './providers/IRuleSetProvider';
import type { RuleSetProviderFactory } from './providers/RuleSetProviderFactory';
import { CampaignRuleSetDecorator } from './providers/CampaignRuleSetDecorator';
import type { CatalogEntry, ItemStats, NewRuleOverride, RuleOverride, RuleSystem, StatBlock, TargetType } from './ruleset.types';
import { DomainError, NotFoundError, ServiceUnavailableError, UnprocessableError } from '../../shared/errors';

export const DEFAULT_RULE_SYSTEM = { name: 'D&D 5e', slug: 'dnd5e', sourceType: 'dnd5eapi' };

export interface EffectiveRuleSet {
  ruleSystem: { _id: string; name: string };
  catalogAvailable: boolean;
  total: number;
  entries: CatalogEntry[];
  overrides: RuleOverride[];
}

export class RuleSetService {
  constructor(
    private readonly ruleSets: IRuleSetRepository,
    private readonly ruleSystems: IRuleSystemRepository,
    private readonly factory: RuleSetProviderFactory
  ) {}

  async ensureDefaultRuleSystems() {
    await this.ruleSystems.upsert(DEFAULT_RULE_SYSTEM);
  }

  listRuleSystems() {
    return this.ruleSystems.findAll();
  }

  async assignBaseRuleSystem(campaignId: string, ruleSystemId?: string) {
    const system = ruleSystemId ? await this.ruleSystems.findById(ruleSystemId) : await this.defaultSystem();
    if (!system) throw new NotFoundError('El sistema de reglas no existe');
    return this.ruleSets.save(campaignId, system._id);
  }

  async getRuleSystemSummary(campaignId: string) {
    const { system } = await this.loadRuleSet(campaignId);
    return { _id: system._id, name: system.name };
  }

  // RuleSet efectivo: el catálogo base con los overrides de la campaña ya aplicados.
  async getEffectiveRuleSet(campaignId: string, targetType: TargetType, query = '', limit = 100): Promise<EffectiveRuleSet> {
    const { system, overrides, decorated } = await this.build(campaignId);
    const summary = { _id: system._id, name: system.name };
    try {
      const needle = query.trim().toLowerCase();
      const all = await decorated.list(targetType);
      const matches = needle ? all.filter((e) => e.name.toLowerCase().includes(needle) || e.key.includes(needle)) : all;
      return { ruleSystem: summary, catalogAvailable: true, total: matches.length, entries: matches.slice(0, limit), overrides };
    } catch (error) {
      if (error instanceof ServiceUnavailableError) {
        return { ruleSystem: summary, catalogAvailable: false, total: 0, entries: [], overrides };
      }
      throw error;
    }
  }

  async getEffectiveEntry(campaignId: string, targetType: TargetType, key: string): Promise<ItemStats> {
    const { decorated } = await this.build(campaignId);
    switch (targetType) {
      case 'spell': return decorated.getSpell(key);
      case 'weapon': return decorated.getWeapon(key);
      case 'item': return decorated.getItem(key);
      default: throw new DomainError('Solo se pueden consultar ítems, armas y hechizos');
    }
  }

  async getOverrides(campaignId: string) {
    return (await this.loadRuleSet(campaignId)).overrides;
  }

  async createOverride(campaignId: string, data: NewRuleOverride) {
    const { base } = await this.build(campaignId);
    if (data.overrideType === 'modify_stat') {
      if (data.targetType === 'category') throw new DomainError('No se pueden modificar las estadísticas de una categoría');
      if (Object.keys(data.newStats).length === 0) throw new DomainError('Indicá al menos una estadística nueva');
    }
    await this.assertExistsInCatalog(base, data.targetType, data.targetKey);
    return this.ruleSets.saveOverride(campaignId, data);
  }

  async removeOverride(campaignId: string, overrideId: string) {
    await this.loadRuleSet(campaignId);
    if (!(await this.ruleSets.deleteOverride(campaignId, overrideId))) throw new NotFoundError('El override no existe');
  }

  async isBanned(campaignId: string, targetKey: string, targetType: TargetType = 'item') {
    const { decorated } = await this.build(campaignId);
    try {
      return await decorated.isBanned(targetType, targetKey);
    } catch (error) {
      if (error instanceof ServiceUnavailableError) return this.hasDirectBan(await this.getOverrides(campaignId), targetType, targetKey);
      throw error;
    }
  }

  // Puerto usado por Personajes y por el efecto de botín.
  async findBanned(campaignId: string, itemKeys: string[]) {
    const flags = await Promise.all(itemKeys.map((key) => this.isBanned(campaignId, key)));
    return itemKeys.filter((_, i) => flags[i]);
  }

  deleteByCampaign(campaignId: string) {
    return this.ruleSets.deleteByCampaign(campaignId);
  }

  // ----- Internos -----
  private async build(campaignId: string) {
    const { system, overrides } = await this.loadRuleSet(campaignId);
    const base = this.factory.createFor(system);
    return { system, overrides, base, decorated: new CampaignRuleSetDecorator(base, overrides) as IRuleSetProvider };
  }

  // Las campañas anteriores al módulo reciben el sistema base por defecto la primera vez que se consultan.
  private async loadRuleSet(campaignId: string): Promise<{ system: RuleSystem; overrides: RuleOverride[] }> {
    let ruleSet = await this.ruleSets.findWithOverrides(campaignId);
    if (!ruleSet) ruleSet = await this.assignBaseRuleSystem(campaignId);
    const system = await this.ruleSystems.findById(ruleSet.ruleSystem);
    if (!system) throw new NotFoundError('El sistema de reglas de la campaña no existe');
    return { system, overrides: ruleSet.overrides };
  }

  private async defaultSystem() {
    return (await this.ruleSystems.findBySlug(DEFAULT_RULE_SYSTEM.slug)) ?? this.ruleSystems.upsert(DEFAULT_RULE_SYSTEM);
  }

  private async assertExistsInCatalog(base: IRuleSetProvider, type: TargetType, key: string) {
    if (type === 'category') {
      const categories = await base.list('category');
      if (!categories.some((c) => c.key === key)) throw new NotFoundError('La categoría no existe en el catálogo');
      return;
    }
    try {
      if (type === 'spell') await base.getSpell(key);
      else if (type === 'weapon') await base.getWeapon(key);
      else await base.getItem(key);
    } catch (error) {
      if (error instanceof NotFoundError) throw new UnprocessableError('El ítem no existe en el catálogo');
      throw error;
    }
  }

  private hasDirectBan(overrides: RuleOverride[], type: TargetType, key: string) {
    return overrides.some((o) => o.overrideType === 'ban' && o.targetKey === key && (o.targetType === type || (type !== 'spell' && o.targetType !== 'spell' && o.targetType !== 'category')));
  }
}

export type { StatBlock };
