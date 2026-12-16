import { CampaignModel } from './campaign.model';
import { plain } from '../../shared/mongo';
import type { Campaign } from './campaign.types';

// Interfaz: oculta el motor de persistencia (su secreto).
export interface ICampaignRepository {
  findById(id: string): Promise<Campaign | null>;
  findByInviteCode(code: string): Promise<Campaign | null>;
  findByDM(userId: string): Promise<Campaign[]>;
  findByPlayer(userId: string): Promise<Campaign[]>;
  create(data: { name: string; description: string; DM: string; inviteCode: string }): Promise<Campaign>;
  update(id: string, patch: Partial<Pick<Campaign, 'name' | 'description' | 'inviteCode'>>): Promise<Campaign | null>;
  addPlayer(campaignId: string, userId: string): Promise<void>;
  removePlayer(campaignId: string, userId: string): Promise<void>;
  delete(id: string): Promise<void>;
}

export class MongoCampaignRepository implements ICampaignRepository {
  async findById(id: string) {
    const doc = await CampaignModel.findById(id);
    return doc ? plain<Campaign>(doc) : null;
  }
  async findByInviteCode(code: string) {
    const doc = await CampaignModel.findOne({ inviteCode: code });
    return doc ? plain<Campaign>(doc) : null;
  }
  async findByDM(userId: string) {
    return (await CampaignModel.find({ DM: userId }).sort({ createdAt: 1 })).map((d) => plain<Campaign>(d));
  }
  async findByPlayer(userId: string) {
    return (await CampaignModel.find({ players: userId }).sort({ createdAt: 1 })).map((d) => plain<Campaign>(d));
  }
  async create(data: { name: string; description: string; DM: string; inviteCode: string }) {
    return plain<Campaign>(await CampaignModel.create({ ...data, players: [] }));
  }
  async update(id: string, patch: Partial<Pick<Campaign, 'name' | 'description' | 'inviteCode'>>) {
    const doc = await CampaignModel.findByIdAndUpdate(id, patch, { new: true });
    return doc ? plain<Campaign>(doc) : null;
  }
  async addPlayer(campaignId: string, userId: string) {
    await CampaignModel.updateOne({ _id: campaignId }, { $addToSet: { players: userId } });
  }
  async removePlayer(campaignId: string, userId: string) {
    await CampaignModel.updateOne({ _id: campaignId }, { $pull: { players: userId } });
  }
  async delete(id: string) {
    await CampaignModel.deleteOne({ _id: id });
  }
}
