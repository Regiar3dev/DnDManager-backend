import { SessionModel } from './session.model';
import { plain } from '../../shared/mongo';
import type { CreateSessionData, Session, VoteValue } from './session.types';

type SessionPatch = Partial<Pick<Session, 'title' | 'description' | 'status' | 'startDate' | 'endDate' | 'notesDM' | 'notesPlayers' | 'dateConfirmed'>>;

// Interfaz: oculta el motor y la estructura de persistencia (su secreto).
export interface ISessionRepository {
  findById(id: string): Promise<Session | null>;
  findByCampaign(campaignId: string): Promise<Session[]>;
  findPrevious(campaignId: string, sessionNumber: number): Promise<Session | null>;
  create(campaignId: string, data: CreateSessionData): Promise<Session>;
  update(id: string, patch: SessionPatch): Promise<Session | null>;
  addParticipant(id: string, userId: string): Promise<Session | null>;
  removeParticipant(id: string, userId: string): Promise<Session | null>;
  addProposal(id: string, date: Date): Promise<void>;
  deleteProposal(id: string, proposalId: string): Promise<void>;
  upsertVote(id: string, proposalId: string, userId: string, vote: VoteValue): Promise<void>;
  deleteByCampaign(campaignId: string): Promise<void>;
}

export class MongoSessionRepository implements ISessionRepository {
  async findById(id: string) {
    const doc = await SessionModel.findById(id);
    return doc ? plain<Session>(doc) : null;
  }
  async findByCampaign(campaignId: string) {
    return (await SessionModel.find({ campaign: campaignId }).sort({ sessionNumber: 1 })).map((d) => plain<Session>(d));
  }
  async findPrevious(campaignId: string, sessionNumber: number) {
    const doc = await SessionModel.findOne({ campaign: campaignId, sessionNumber: { $lt: sessionNumber } }).sort({ sessionNumber: -1 });
    return doc ? plain<Session>(doc) : null;
  }
  async create(campaignId: string, data: CreateSessionData) {
    const last = await SessionModel.findOne({ campaign: campaignId }).sort({ sessionNumber: -1 }).select('sessionNumber');
    const doc = await SessionModel.create({ ...data, campaign: campaignId, sessionNumber: (last?.sessionNumber ?? 0) + 1, status: 'planned' });
    return plain<Session>(doc);
  }
  async update(id: string, patch: SessionPatch) {
    const doc = await SessionModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
    return doc ? plain<Session>(doc) : null;
  }
  async addParticipant(id: string, userId: string) {
    const doc = await SessionModel.findByIdAndUpdate(id, { $addToSet: { participants: userId } }, { new: true });
    return doc ? plain<Session>(doc) : null;
  }
  async removeParticipant(id: string, userId: string) {
    const doc = await SessionModel.findByIdAndUpdate(id, { $pull: { participants: userId } }, { new: true });
    return doc ? plain<Session>(doc) : null;
  }
  async addProposal(id: string, date: Date) {
    await SessionModel.updateOne({ _id: id }, { $push: { dateProposals: { date, votes: [] } } });
  }
  async deleteProposal(id: string, proposalId: string) {
    await SessionModel.updateOne({ _id: id }, { $pull: { dateProposals: { _id: proposalId } } });
  }
  async upsertVote(id: string, proposalId: string, userId: string, vote: VoteValue) {
    const updated = await SessionModel.updateOne(
      { _id: id, 'dateProposals._id': proposalId, 'dateProposals.votes.user': userId },
      { $set: { 'dateProposals.$[p].votes.$[v].vote': vote } },
      { arrayFilters: [{ 'p._id': proposalId }, { 'v.user': userId }] }
    );
    if (updated.modifiedCount === 0 && updated.matchedCount === 0) {
      await SessionModel.updateOne({ _id: id, 'dateProposals._id': proposalId }, { $push: { 'dateProposals.$.votes': { user: userId, vote } } });
    }
  }
  async deleteByCampaign(campaignId: string) {
    await SessionModel.deleteMany({ campaign: campaignId });
  }
}
