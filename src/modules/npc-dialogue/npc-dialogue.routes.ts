import express, { RequestHandler } from 'express';
import type { NpcDialogueController } from './npc-dialogue.controller';
import type { CampaignAccess } from '../../shared/middleware/campaignAccess.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { NpcDialogueSchema, SaveDialogueSchema } from './npc-dialogue.schema';

// /api/sessions/:sessionId/npc-dialogue(s)
export function createNpcDialogueRouter(c: NpcDialogueController, access: CampaignAccess, authChain: RequestHandler[]) {
  const router = express.Router({ mergeParams: true });
  router.use(...authChain);
  const dm = access.requireRole('DM');
  router.post('/npc-dialogue', dm, validate(NpcDialogueSchema), c.generate);
  router.post('/npc-dialogues', dm, validate(SaveDialogueSchema), c.save);
  router.get('/npc-dialogues', dm, c.list);
  return router;
}

// /api/demo: interruptor para simular la caída del servicio de IA
export function createDemoRouter(c: NpcDialogueController) {
  const router = express.Router();
  router.get('/dialogue-failure', c.getFailureSwitch);
  router.post('/dialogue-failure', c.setFailureSwitch);
  return router;
}
