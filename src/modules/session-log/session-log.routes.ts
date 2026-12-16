import express, { RequestHandler } from 'express';
import joi from 'joi';
import type { SessionLogController } from './session-log.controller';
import type { CampaignAccess } from '../../shared/middleware/campaignAccess.middleware';
import { validate } from '../../shared/middleware/validation.middleware';

const LogEntrySchema = joi.object({
  type: joi.string().valid('combat', 'general').required(),
  message: joi.string().trim().required(),
  characterIds: joi.array().items(joi.string().hex().length(24)).optional(),
}).unknown(false);

export function createSessionLogRouter(c: SessionLogController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router({ mergeParams: true });
  router.use(...authChain);
  router.post('/', access.requireRole('DM'), validate(LogEntrySchema), c.create);
  router.get('/', access.requireMember, c.list);
  return router;
}
