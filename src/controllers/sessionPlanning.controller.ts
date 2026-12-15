import { Request, Response } from 'express';
import SessionPlanningService, { SessionRuleError } from '../services/SessionPlanning.service';

function handle(fn: (req: Request) => Promise<unknown>, status = 200) {
  return async (req: Request, res: Response) => {
    try {
      res.status(status).json(await fn(req));
    } catch (error) {
      if (error instanceof SessionRuleError) return res.status(error.status).json({ error: error.message });
      console.error('Error en la planificación de la sesión:', error);
      res.status(500).json({ error: 'Error interno' });
    }
  };
}

export default class SessionPlanningController {
  static getProposals = handle(req => SessionPlanningService.getProposals(req.params.sessionId!));
  static addProposal = handle(req => SessionPlanningService.addProposal(req.params.sessionId!, new Date(req.body.date)), 201);
  static removeProposal = handle(req => SessionPlanningService.removeProposal(req.params.sessionId!, req.params.proposalId!));
  static vote = handle(req => SessionPlanningService.vote(req.params.sessionId!, req.params.proposalId!, req.user._id.toString(), req.body.vote));
  static confirmDate = handle(req => SessionPlanningService.confirmDate(req.params.sessionId!, req.body.proposalId));
  static reschedule = handle(req => SessionPlanningService.reschedule(req.params.sessionId!, new Date(req.body.date)));
  static carryNotes = handle(req => SessionPlanningService.carryNotes(req.params.sessionId!, req.body.dm, req.body.players));
}
