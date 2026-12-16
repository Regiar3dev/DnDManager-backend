import express, { RequestHandler } from 'express';
import type { SessionController } from './session.controller';
import type { CampaignAccess } from '../../shared/middleware/campaignAccess.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import {
  CarryNotesSchema, ConfirmDateSchema, CreateSessionSchema, NoteSchema, ProposalSchema, RescheduleSchema, VoteSchema,
} from './session.schema';

// /api/campaigns/:campaignId/sessions
export function createCampaignSessionsRouter(c: SessionController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router({ mergeParams: true });
  router.use(...authChain);
  router.post('/', access.requireRole('DM'), validate(CreateSessionSchema), c.create);
  router.get('/', access.requireMember, c.listByCampaign);
  return router;
}

// /api/sessions
export function createSessionRouter(c: SessionController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router();
  router.use(...authChain);
  const dm = access.requireRole('DM');

  router.get('/:sessionId', access.requireMember, c.details);
  router.post('/:sessionId/join', access.requireRole('Player'), c.join);
  router.post('/:sessionId/leave', access.requireRole('Player'), c.leave);

  router.post('/:sessionId/start', dm, c.start);
  router.post('/:sessionId/pause', dm, c.pause);
  router.post('/:sessionId/resume', dm, c.resume);
  router.post('/:sessionId/end', dm, c.end);
  router.patch('/:sessionId/reschedule', dm, validate(RescheduleSchema), c.reschedule);

  router.put('/:sessionId/note', dm, validate(NoteSchema), c.updateNote);
  router.post('/:sessionId/carry-notes', dm, validate(CarryNotesSchema), c.carryNotes);

  router.get('/:sessionId/proposals', access.requireMember, c.getProposals);
  router.post('/:sessionId/proposals', dm, validate(ProposalSchema), c.addProposal);
  router.delete('/:sessionId/proposals/:proposalId', dm, c.removeProposal);
  router.post('/:sessionId/proposals/:proposalId/vote', access.requireRole('Player'), validate(VoteSchema), c.vote);
  router.post('/:sessionId/confirm-date', dm, validate(ConfirmDateSchema), c.confirmDate);
  return router;
}
