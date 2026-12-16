import { CampaignRuleSetModel, RuleSystemModel } from './ruleset.model';
import { plain } from '../../shared/mongo';
import type { CampaignRuleSet, NewRuleOverride, RuleOverride, RuleSystem } from './ruleset.types';

export interface IRuleSystemRepository {
  findAll(): Promise<RuleSystem[]>;
  findById(id: string): Promise<RuleSystem | null>;
  findBySlug(slug: string): Promise<RuleSystem | null>;
  upsert(data: Omit<RuleSystem, '_id'>): Promise<RuleSystem>;
}

// Interfaz: oculta el motor de persistencia.
export interface IRuleSetRepository {
  findWithOverrides(campaignId: string): Promise<CampaignRuleSet | null>;
  save(campaignId: string, ruleSystemId: string): Promise<CampaignRuleSet>;
  saveOverride(campaignId: string, override: NewRuleOverride): Promise<RuleOverride>;
  deleteOverride(campaignId: string, overrideId: string): Promise<boolean>;
  deleteByCampaign(campaignId: string): Promise<void>;
}

export class MongoRuleSystemRepository implements IRuleSystemRepository {
  async findAll() {
    return (await RuleSystemModel.find().sort({ name: 1 })).map((d) => plain<RuleSystem>(d));
  }
  async findById(id: string) {
    const doc = await RuleSystemModel.findById(id);
    return doc ? plain<RuleSystem>(doc) : null;
  }
  async findBySlug(slug: string) {
    const doc = await RuleSystemModel.findOne({ slug });
    return doc ? plain<RuleSystem>(doc) : null;
  }
  async upsert(data: Omit<RuleSystem, '_id'>) {
    const doc = await RuleSystemModel.findOneAndUpdate({ slug: data.slug }, data, { upsert: true, new: true });
    return plain<RuleSystem>(doc);
  }
}

export class MongoRuleSetRepository implements IRuleSetRepository {
  async findWithOverrides(campaignId: string) {
    const doc = await CampaignRuleSetModel.findOne({ campaign: campaignId });
    return doc ? plain<CampaignRuleSet>(doc) : null;
  }
  async save(campaignId: string, ruleSystemId: string) {
    const doc = await CampaignRuleSetModel.findOneAndUpdate(
      { campaign: campaignId },
      { $set: { ruleSystem: ruleSystemId } },
      { upsert: true, new: true }
    );
    return plain<CampaignRuleSet>(doc);
  }
  // Un único override por objetivo en cada campaña: el nuevo reemplaza al anterior.
  async saveOverride(campaignId: string, override: NewRuleOverride) {
    await CampaignRuleSetModel.updateOne(
      { campaign: campaignId },
      { $pull: { overrides: { targetType: override.targetType, targetKey: override.targetKey } } }
    );
    const doc = await CampaignRuleSetModel.findOneAndUpdate({ campaign: campaignId }, { $push: { overrides: override } }, { new: true });
    const saved = plain<CampaignRuleSet>(doc);
    return saved.overrides.filter((o) => o.targetType === override.targetType && o.targetKey === override.targetKey).pop()!;
  }
  async deleteOverride(campaignId: string, overrideId: string) {
    const res = await CampaignRuleSetModel.updateOne({ campaign: campaignId }, { $pull: { overrides: { _id: overrideId } } });
    return res.modifiedCount > 0;
  }
  async deleteByCampaign(campaignId: string) {
    await CampaignRuleSetModel.deleteOne({ campaign: campaignId });
  }
}
