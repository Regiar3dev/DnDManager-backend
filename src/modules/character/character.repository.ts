import { CharacterModel } from './character.model';
import { plain } from '../../shared/mongo';
import type { Character, CharacterWithOwner, NewCharacter } from './character.types';

// Interfaz: oculta el motor de persistencia (su secreto).
export interface ICharacterRepository {
  findById(id: string): Promise<Character | null>;
  findByIds(ids: string[]): Promise<Character[]>;
  findByOwner(userId: string): Promise<Character[]>;
  findByCampaign(campaignId: string): Promise<Character[]>;
  findByCampaignWithOwners(campaignId: string): Promise<CharacterWithOwner[]>;
  create(data: NewCharacter): Promise<Character>;
  update(id: string, patch: Partial<NewCharacter>): Promise<Character | null>;
  delete(id: string): Promise<void>;
  deleteByCampaign(campaignId: string): Promise<void>;
}

export class MongoCharacterRepository implements ICharacterRepository {
  async findById(id: string) {
    const doc = await CharacterModel.findById(id);
    return doc ? plain<Character>(doc) : null;
  }
  async findByIds(ids: string[]) {
    return (await CharacterModel.find({ _id: { $in: ids } })).map((d) => plain<Character>(d));
  }
  async findByOwner(userId: string) {
    return (await CharacterModel.find({ owner: userId })).map((d) => plain<Character>(d));
  }
  async findByCampaign(campaignId: string) {
    return (await CharacterModel.find({ campaign: campaignId }).sort({ createdAt: 1 })).map((d) => plain<Character>(d));
  }
  async findByCampaignWithOwners(campaignId: string) {
    const docs = await CharacterModel.find({ campaign: campaignId }).sort({ createdAt: 1 }).populate('owner', 'displayName');
    return docs.map((d) => plain<CharacterWithOwner>(d));
  }
  async create(data: NewCharacter) {
    return plain<Character>(await CharacterModel.create(data));
  }
  async update(id: string, patch: Partial<NewCharacter>) {
    const doc = await CharacterModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
    return doc ? plain<Character>(doc) : null;
  }
  async delete(id: string) {
    await CharacterModel.deleteOne({ _id: id });
  }
  async deleteByCampaign(campaignId: string) {
    await CharacterModel.deleteMany({ campaign: campaignId });
  }
}
