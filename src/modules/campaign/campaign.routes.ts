import express, { RequestHandler } from 'express';
import type { CampaignController } from './campaign.controller';
import type { CampaignAccess } from '../../shared/middleware/campaignAccess.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { CampaignCreateSchema, CampaignUpdateSchema, JoinCampaignSchema } from './campaign.schema';

export function createCampaignRouter(c: CampaignController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router();
  router.use(...authChain);

  router.post('/', validate(CampaignCreateSchema), c.create);
  router.get('/my', c.list);
  router.post('/join', validate(JoinCampaignSchema), c.join);
  router.get('/:campaignId', c.details);
  router.patch('/:campaignId', access.requireRole('DM'), validate(CampaignUpdateSchema), c.update);
  router.delete('/:campaignId', access.requireRole('DM'), c.remove);
  router.post('/:campaignId/invite-code/regenerate', access.requireRole('DM'), c.regenerateCode);
  router.delete('/:campaignId/players/:userId', access.requireRole('DM'), c.removePlayer);
  router.post('/:campaignId/leave', access.requireRole('Player'), c.leave);
  return router;
}
