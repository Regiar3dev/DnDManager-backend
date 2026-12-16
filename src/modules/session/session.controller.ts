import { Request, Response } from 'express';
import type { SessionService } from './session.service';
import { currentUser, param } from '../../shared/http';

export class SessionController {
  constructor(private readonly service: SessionService) {}

  private sid = (req: Request) => param(req, 'sessionId');

  create = async (req: Request, res: Response) => res.status(201).json(await this.service.createSession(param(req, 'campaignId'), req.body));
  listByCampaign = async (req: Request, res: Response) =>
    res.status(200).json(await this.service.getCampaignSessions(param(req, 'campaignId'), currentUser(req)._id));
  details = async (req: Request, res: Response) => res.status(200).json(await this.service.getSessionView(this.sid(req), currentUser(req)._id));

  join = async (req: Request, res: Response) => res.status(200).json(await this.service.joinSession(this.sid(req), currentUser(req)._id));
  leave = async (req: Request, res: Response) => res.status(200).json(await this.service.leaveSession(this.sid(req), currentUser(req)._id));
  start = async (req: Request, res: Response) => res.status(200).json(await this.service.startSession(this.sid(req)));
  pause = async (req: Request, res: Response) => res.status(200).json(await this.service.pauseSession(this.sid(req)));
  resume = async (req: Request, res: Response) => res.status(200).json(await this.service.resumeSession(this.sid(req)));
  end = async (req: Request, res: Response) => res.status(200).json(await this.service.endSession(this.sid(req)));
  reschedule = async (req: Request, res: Response) => res.status(200).json(await this.service.rescheduleSession(this.sid(req), new Date(req.body.date)));

  updateNote = async (req: Request, res: Response) => res.status(200).json(await this.service.updateNotes(this.sid(req), req.body.note, req.body.forDM));
  carryNotes = async (req: Request, res: Response) => res.status(200).json(await this.service.transferNotes(this.sid(req), req.body.dm, req.body.players));

  getProposals = async (req: Request, res: Response) => res.status(200).json(await this.service.getDateProposals(this.sid(req)));
  addProposal = async (req: Request, res: Response) => res.status(201).json(await this.service.addDateProposal(this.sid(req), new Date(req.body.date)));
  removeProposal = async (req: Request, res: Response) =>
    res.status(200).json(await this.service.removeDateProposal(this.sid(req), param(req, 'proposalId')));
  vote = async (req: Request, res: Response) =>
    res.status(200).json(await this.service.voteDateProposal(this.sid(req), param(req, 'proposalId'), currentUser(req)._id, req.body.vote));
  confirmDate = async (req: Request, res: Response) => res.status(200).json(await this.service.confirmDate(this.sid(req), req.body.proposalId));
}
