import { Schema, model } from 'mongoose';

const campaignSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: '' },
    DM: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    players: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    inviteCode: { type: String, required: true, unique: true, index: true },
  },
  { timestamps: true }
);

export const CampaignModel = model('Campaign', campaignSchema);
