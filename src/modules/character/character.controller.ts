import { Request, Response } from 'express';
import type { CharacterService } from './character.service';
import { currentUser, param } from '../../shared/http';

export class CharacterController {
  constructor(private readonly service: CharacterService) {}

  create = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.createCharacter(param(req, 'campaignId'), currentUser(req)._id, req.body));
  };
  listByCampaign = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.getCampaignCharacters(param(req, 'campaignId')));
  };
  listMine = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.getPlayerCharacters(currentUser(req)._id));
  };
  details = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.getCharacterDetails(param(req, 'characterId'), currentUser(req)._id));
  };
  update = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.updateCharacter(param(req, 'characterId'), currentUser(req)._id, req.body));
  };
  remove = async (req: Request, res: Response) => {
    await this.service.deleteCharacter(param(req, 'characterId'), currentUser(req)._id);
    res.status(200).json({ message: 'Personaje eliminado' });
  };
}
