import express, { RequestHandler } from 'express';
import type { SessionEventController } from './event.controller';
import type { CampaignAccess } from '../../shared/middleware/campaignAccess.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { RegisterEventSchema } from './event.schema';

// /api/sessions/:sessionId/events
export function createSessionEventsRouter(c: SessionEventController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router({ mergeParams: true });
  router.use(...authChain);
  router.post('/', access.requireRole('DM'), validate(RegisterEventSchema), c.register);
  router.get('/', access.requireMember, c.list);
  return router;
}
