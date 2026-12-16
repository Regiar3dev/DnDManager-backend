import express, { RequestHandler } from 'express';
import type { RuleSetController } from './ruleset.controller';
import type { CampaignAccess } from '../../shared/middleware/campaignAccess.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { OverrideSchema } from './ruleset.schema';

// /api/rulesystems
export function createRuleSystemsRouter(c: RuleSetController, authChain: RequestHandler[]) {
  const router = express.Router();
  router.use(...authChain);
  router.get('/', c.listSystems);
  return router;
}

// /api/campaigns/:campaignId/ruleset
export function createCampaignRuleSetRouter(c: RuleSetController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router({ mergeParams: true });
  router.use(...authChain);
  router.get('/', access.requireMember, c.effective);
  router.get('/overrides', access.requireMember, c.overrides);
  router.post('/overrides', access.requireRole('DM'), validate(OverrideSchema), c.createOverride);
  router.delete('/overrides/:overrideId', access.requireRole('DM'), c.removeOverride);
  router.get('/entries/:type/:key', access.requireMember, c.entry);
  return router;
}
