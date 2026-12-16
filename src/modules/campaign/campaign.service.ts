import crypto from 'crypto';
import type { ICampaignRepository } from './campaign.repository';
import type { IUserRepository } from '../auth/user.repository';
import type { Campaign, CampaignListItem, CampaignRole, CampaignView } from './campaign.types';
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors';

// Puertos hacia otros módulos: el servicio solo conoce las operaciones que necesita.
export interface ICampaignContent {
  sessionIds(campaignId: string): Promise<string[]>;
  characterIds(campaignId: string): Promise<string[]>;
}
export interface ICampaignDependents {
  deleteByCampaign(campaignId: string): Promise<void>;
}
export interface IRuleSystemAssigner {
  assignBaseRuleSystem(campaignId: string, ruleSystemId?: string): Promise<unknown>;
  getRuleSystemSummary(campaignId: string): Promise<{ _id: string; name: string } | null>;
}

const CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export class CampaignService {
  constructor(
    private readonly campaigns: ICampaignRepository,
    private readonly users: IUserRepository,
    private readonly content: ICampaignContent,
    private readonly ruleSets: IRuleSystemAssigner,
    private readonly dependents: ICampaignDependents[]
  ) {}

  async createCampaign(data: { name: string; description?: string; ruleSystemId?: string }, dmUserId: string) {
    const campaign = await this.campaigns.create({
      name: data.name.trim(),
      description: data.description ?? '',
      DM: dmUserId,
      inviteCode: await this.generateUniqueInviteCode(),
    });
    await this.ruleSets.assignBaseRuleSystem(campaign._id, data.ruleSystemId);
    return campaign;
  }

  async getCampaignsByUserId(userId: string) {
    const [asDM, asPlayer] = await Promise.all([this.campaigns.findByDM(userId), this.campaigns.findByPlayer(userId)]);
    const decorate = async (c: Campaign): Promise<CampaignListItem> => ({
      ...c,
      characters: await this.content.characterIds(c._id),
      sessions: await this.content.sessionIds(c._id),
    });
    return {
      DMCampaigns: await Promise.all(asDM.map(decorate)),
      playerCampaigns: await Promise.all(asPlayer.map(decorate)),
    };
  }

  async getRole(campaignId: string, userId: string): Promise<CampaignRole | null> {
    const campaign = await this.campaigns.findById(campaignId);
    return campaign ? this.roleOf(campaign, userId) : null;
  }

  async getCampaignDetails(campaignId: string, userId: string): Promise<CampaignView> {
    const campaign = await this.require(campaignId);
    const role = this.roleOf(campaign, userId);
    if (!role) throw new ForbiddenError('No sos miembro de esta campaña');
    return this.toViewForRole(campaign, role);
  }

  async updateCampaign(campaignId: string, data: { name?: string; description?: string }) {
    await this.require(campaignId);
    const patch: { name?: string; description?: string } = {};
    if (data.name !== undefined) patch.name = data.name.trim();
    if (data.description !== undefined) patch.description = data.description;
    return (await this.campaigns.update(campaignId, patch))!;
  }

  async deleteCampaign(campaignId: string) {
    await this.require(campaignId);
    await Promise.all(this.dependents.map((d) => d.deleteByCampaign(campaignId)));
    await this.campaigns.delete(campaignId);
  }

  // Invalida el código anterior; los jugadores ya unidos permanecen en la campaña.
  async regenerateInviteCode(campaignId: string) {
    await this.require(campaignId);
    const inviteCode = await this.generateUniqueInviteCode();
    await this.campaigns.update(campaignId, { inviteCode });
    return inviteCode;
  }

  async removePlayer(campaignId: string, userId: string) {
    const campaign = await this.require(campaignId);
    if (campaign.DM === userId) throw new ConflictError('El DM no puede removerse a sí mismo');
    if (!campaign.players.includes(userId)) throw new NotFoundError('El usuario no es jugador de esta campaña');
    await this.campaigns.removePlayer(campaignId, userId);
  }

  async userJoinCampaign(userId: string, inviteCode: string) {
    const campaign = await this.campaigns.findByInviteCode(inviteCode.trim());
    if (!campaign) throw new NotFoundError('El código de invitación no existe');
    if (this.roleOf(campaign, userId)) throw new ConflictError('Ya formás parte de esta campaña');
    await this.campaigns.addPlayer(campaign._id, userId);
    return (await this.campaigns.findById(campaign._id))!;
  }

  async leaveCampaign(userId: string, campaignId: string) {
    const campaign = await this.require(campaignId);
    if (!campaign.players.includes(userId)) throw new NotFoundError('No sos jugador de esta campaña');
    await this.campaigns.removePlayer(campaignId, userId);
  }

  private roleOf(campaign: Campaign, userId: string): CampaignRole | null {
    if (campaign.DM === userId) return 'DM';
    return campaign.players.includes(userId) ? 'Player' : null;
  }

  private async require(campaignId: string) {
    const campaign = await this.campaigns.findById(campaignId);
    if (!campaign) throw new NotFoundError('La campaña no existe');
    return campaign;
  }

  private async toViewForRole(campaign: Campaign, role: CampaignRole): Promise<CampaignView> {
    const profiles = await this.users.findByIds([campaign.DM, ...campaign.players]);
    const nameOf = (id: string) => profiles.find((p) => p._id === id)?.displayName ?? '—';
    const view: CampaignView = {
      _id: campaign._id,
      name: campaign.name,
      description: campaign.description,
      DM: campaign.DM,
      dmName: nameOf(campaign.DM),
      players: campaign.players,
      playerProfiles: campaign.players.map((id) => ({ _id: id, displayName: nameOf(id) })),
      characters: await this.content.characterIds(campaign._id),
      sessions: await this.content.sessionIds(campaign._id),
      ruleSystem: await this.ruleSets.getRuleSystemSummary(campaign._id),
      role,
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
    };
    if (role === 'DM') view.inviteCode = campaign.inviteCode;
    return view;
  }

  private async generateUniqueInviteCode(): Promise<string> {
    for (;;) {
      const code = Array.from({ length: 8 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
      if (!(await this.campaigns.findByInviteCode(code))) return code;
    }
  }
}
