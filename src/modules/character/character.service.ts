import type { ICharacterRepository } from './character.repository';
import type { Character, CharacterWithOwner, NewCharacter } from './character.types';
import { ForbiddenError, NotFoundError, UnprocessableError } from '../../shared/errors';

// Puerto hacia el RuleSet de la campaña: devuelve los ítems prohibidos entre los indicados.
export interface IItemBanChecker {
  findBanned(campaignId: string, itemKeys: string[]): Promise<string[]>;
}

export class CharacterService {
  constructor(private readonly characters: ICharacterRepository, private readonly bans: IItemBanChecker) {}

  async createCharacter(campaignId: string, ownerId: string, data: Omit<NewCharacter, 'campaign' | 'owner'>) {
    await this.assertNoBannedItems(campaignId, data.equipment ?? []);
    return this.characters.create({ ...data, campaign: campaignId, owner: ownerId });
  }

  async getCharacterDetails(characterId: string, userId: string): Promise<Character> {
    const character = await this.requireOwned(characterId, userId);
    return character;
  }

  getPlayerCharacters(userId: string): Promise<Character[]> {
    return this.characters.findByOwner(userId);
  }

  getCampaignCharacters(campaignId: string): Promise<CharacterWithOwner[]> {
    return this.characters.findByCampaignWithOwners(campaignId);
  }

  async updateCharacter(characterId: string, userId: string, patch: Partial<NewCharacter>) {
    const current = await this.requireOwned(characterId, userId);
    if (patch.equipment) await this.assertNoBannedItems(current.campaign, patch.equipment);
    const { campaign: _campaign, owner: _owner, ...safe } = patch;
    return (await this.characters.update(characterId, safe))!;
  }

  async deleteCharacter(characterId: string, userId: string) {
    await this.requireOwned(characterId, userId);
    await this.characters.delete(characterId);
  }

  private async requireOwned(characterId: string, userId: string) {
    const character = await this.characters.findById(characterId);
    if (!character) throw new NotFoundError('El personaje no existe');
    if (character.owner !== userId) throw new ForbiddenError('No sos el dueño de este personaje');
    return character;
  }

  private async assertNoBannedItems(campaignId: string, items: string[]) {
    if (items.length === 0) return;
    const banned = await this.bans.findBanned(campaignId, items);
    if (banned.length) throw new UnprocessableError(`Ítems no permitidos en esta campaña: ${banned.join(', ')}`);
  }
}
