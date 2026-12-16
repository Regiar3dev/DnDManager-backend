import { Request, Response } from 'express';
import type { CampaignService } from './campaign.service';
import { currentUser, param } from '../../shared/http';

export class CampaignController {
  constructor(private readonly service: CampaignService) {}

  create = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.createCampaign(req.body, currentUser(req)._id));
  };
  list = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.getCampaignsByUserId(currentUser(req)._id));
  };
  details = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.getCampaignDetails(param(req, 'campaignId'), currentUser(req)._id));
  };
  update = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.updateCampaign(param(req, 'campaignId'), req.body));
  };
  remove = async (req: Request, res: Response) => {
    await this.service.deleteCampaign(param(req, 'campaignId'));
    res.status(200).json({ message: 'Campaña eliminada' });
  };
  regenerateCode = async (req: Request, res: Response) => {
    res.status(200).json({ inviteCode: await this.service.regenerateInviteCode(param(req, 'campaignId')) });
  };
  removePlayer = async (req: Request, res: Response) => {
    await this.service.removePlayer(param(req, 'campaignId'), param(req, 'userId'));
    res.status(200).json({ message: 'Jugador removido' });
  };
  join = async (req: Request, res: Response) => {
    res.status(200).json(await this.service.userJoinCampaign(currentUser(req)._id, req.body.inviteCode));
  };
  leave = async (req: Request, res: Response) => {
    await this.service.leaveCampaign(currentUser(req)._id, param(req, 'campaignId'));
    res.status(200).json({ message: 'Abandonaste la campaña' });
  };
}
