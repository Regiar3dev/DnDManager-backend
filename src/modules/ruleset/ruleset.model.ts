import { Schema, model } from 'mongoose';

const ruleSystemSchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    sourceType: { type: String, required: true },
  },
  { timestamps: true }
);

const campaignRuleSetSchema = new Schema(
  {
    campaign: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true, unique: true },
    ruleSystem: { type: Schema.Types.ObjectId, ref: 'RuleSystem', required: true },
    overrides: [
      {
        targetType: { type: String, enum: ['item', 'spell', 'weapon', 'category'], required: true },
        targetKey: { type: String, required: true },
        overrideType: { type: String, enum: ['ban', 'modify_stat'], required: true },
        newStats: { type: Schema.Types.Mixed },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const RuleSystemModel = model('RuleSystem', ruleSystemSchema);
export const CampaignRuleSetModel = model('CampaignRuleSet', campaignRuleSetSchema);
