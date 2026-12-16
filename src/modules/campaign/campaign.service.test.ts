import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CampaignService } from './campaign.service';
import { InMemoryCampaigns, InMemoryUsers } from '../../test/fakes';

describe('CampaignService (con repositorios en memoria)', () => {
  let campaigns: InMemoryCampaigns, users: InMemoryUsers, service: CampaignService;
  const assign = vi.fn(async () => ({}));
  const cleanup = { deleteByCampaign: vi.fn(async () => {}) };
  let dm: ReturnType<InMemoryUsers['add']>, ana: ReturnType<InMemoryUsers['add']>;

  beforeEach(() => {
    campaigns = new InMemoryCampaigns(); users = new InMemoryUsers();
    dm = users.add('Manuel'); ana = users.add('Ana');
    assign.mockClear(); cleanup.deleteByCampaign.mockClear();
    service = new CampaignService(
      campaigns, users,
      { sessionIds: async () => [], characterIds: async () => [] },
      { assignBaseRuleSystem: assign, getRuleSystemSummary: async () => ({ _id: 'rs', name: 'D&D 5e' }) },
      [cleanup]
    );
  });

  it('crea la campaña con el usuario como DM, un código de 8 caracteres y el sistema base', async () => {
    const c = await service.createCampaign({ name: ' La Maldición ' }, dm._id);
    expect(c).toMatchObject({ name: 'La Maldición', DM: dm._id });
    expect(c.inviteCode).toHaveLength(8);
    expect(assign).toHaveBeenCalledWith(c._id, undefined);
  });
  it('los jugadores se unen con el código; un código inválido o repetido se rechaza', async () => {
    const c = await service.createCampaign({ name: 'X' }, dm._id);
    await service.userJoinCampaign(ana._id, c.inviteCode);
    expect((await campaigns.findById(c._id))?.players).toEqual([ana._id]);
    await expect(service.userJoinCampaign(ana._id, c.inviteCode)).rejects.toThrow(/Ya formás parte/);
    await expect(service.userJoinCampaign(users.add('Luis')._id, 'INVALIDO')).rejects.toThrow(/no existe/);
  });
  it('regenerar el código invalida el anterior y conserva a los jugadores', async () => {
    const c = await service.createCampaign({ name: 'X' }, dm._id);
    await service.userJoinCampaign(ana._id, c.inviteCode);
    const fresh = await service.regenerateInviteCode(c._id);
    expect(fresh).not.toBe(c.inviteCode);
    await expect(service.userJoinCampaign(users.add('Luis')._id, c.inviteCode)).rejects.toThrow();
    expect((await campaigns.findById(c._id))?.players).toEqual([ana._id]);
  });
  it('el DM no puede removerse a sí mismo', async () => {
    const c = await service.createCampaign({ name: 'X' }, dm._id);
    await expect(service.removePlayer(c._id, dm._id)).rejects.toThrow(/a sí mismo/);
  });
  it('el Jugador recibe una vista reducida, sin el código de invitación', async () => {
    const c = await service.createCampaign({ name: 'X' }, dm._id);
    await service.userJoinCampaign(ana._id, c.inviteCode);
    const asPlayer = await service.getCampaignDetails(c._id, ana._id);
    const asDM = await service.getCampaignDetails(c._id, dm._id);
    expect(asPlayer.inviteCode).toBeUndefined();
    expect(asPlayer.role).toBe('Player');
    expect(asDM.inviteCode).toBe(c.inviteCode);
    expect(asDM.playerProfiles).toEqual([{ _id: ana._id, displayName: 'Ana' }]);
  });
  it('un usuario ajeno no puede ver la campaña', async () => {
    const c = await service.createCampaign({ name: 'X' }, dm._id);
    await expect(service.getCampaignDetails(c._id, users.add('Extraño')._id)).rejects.toThrow(/miembro/);
  });
  it('eliminar la campaña elimina también sus datos dependientes', async () => {
    const c = await service.createCampaign({ name: 'X' }, dm._id);
    await service.deleteCampaign(c._id);
    expect(cleanup.deleteByCampaign).toHaveBeenCalledWith(c._id);
    expect(await campaigns.findById(c._id)).toBeNull();
  });
});
