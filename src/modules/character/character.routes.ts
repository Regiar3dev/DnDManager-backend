import express, { RequestHandler } from 'express';
import type { CharacterController } from './character.controller';
import type { CampaignAccess } from '../../shared/middleware/campaignAccess.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { CharacterCreateSchema, CharacterUpdateSchema } from './character.schema';

// /api/campaigns/:campaignId/characters
export function createCampaignCharactersRouter(c: CharacterController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router({ mergeParams: true });
  router.use(...authChain);
  router.post('/', access.requireRole('Player'), validate(CharacterCreateSchema), c.create);
  router.get('/', access.requireMember, c.listByCampaign);
  return router;
}

// /api/characters
export function createCharacterRouter(c: CharacterController, authChain: RequestHandler[]) {
  const router = express.Router();
  router.use(...authChain);
  router.get('/', c.listMine);
  router.get('/:characterId', c.details);
  router.put('/:characterId', validate(CharacterUpdateSchema), c.update);
  router.delete('/:characterId', c.remove);
  return router;
}
