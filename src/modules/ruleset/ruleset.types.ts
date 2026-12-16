export type TargetType = 'item' | 'spell' | 'weapon' | 'category';
export type StatValue = string | number | boolean;
export type StatBlock = Record<string, StatValue>;

export interface CatalogEntry {
  key: string;
  name: string;
  type: TargetType;
  banned?: boolean;
  modified?: boolean;
  overrideId?: string;
}

export interface ItemStats {
  key: string;
  name: string;
  category: string;
  stats: StatBlock;
  banned?: boolean;
  modified?: boolean;
}
export type SpellStats = ItemStats;
export type WeaponStats = ItemStats;
export type MonsterStats = ItemStats;

interface BaseOverride {
  _id: string;
  targetType: TargetType;
  targetKey: string;
  createdAt?: string;
}
// RuleOverride <|-- BanOverride / StatModifierOverride
export interface BanOverride extends BaseOverride {
  overrideType: 'ban';
}
export interface StatModifierOverride extends BaseOverride {
  overrideType: 'modify_stat';
  newStats: StatBlock;
}
export type RuleOverride = BanOverride | StatModifierOverride;
export type NewRuleOverride =
  | { targetType: TargetType; targetKey: string; overrideType: 'ban' }
  | { targetType: TargetType; targetKey: string; overrideType: 'modify_stat'; newStats: StatBlock };

export interface RuleSystem {
  _id: string;
  name: string;
  slug: string;
  sourceType: string;
}

export interface CampaignRuleSet {
  _id: string;
  campaign: string;
  ruleSystem: string;
  overrides: RuleOverride[];
}
