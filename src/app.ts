import express from 'express';
import cors from 'cors';
import type { Container } from './container';
import { errorHandler } from './shared/http';
import { authenticate } from './shared/middleware/auth.middleware';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createCampaignRouter } from './modules/campaign/campaign.routes';
import { createCampaignCharactersRouter, createCharacterRouter } from './modules/character/character.routes';
import { createCampaignSessionsRouter, createSessionRouter } from './modules/session/session.routes';
import { createSessionEventsRouter } from './modules/event/event.routes';
import { createSessionLogRouter } from './modules/session-log/session-log.routes';
import { createCampaignRuleSetRouter, createRuleSystemsRouter } from './modules/ruleset/ruleset.routes';
import { createDemoRouter, createNpcDialogueRouter } from './modules/npc-dialogue/npc-dialogue.routes';

export function createApp(c: Container) {
  const app = express();
  app.use(express.json());
  app.use(cors());

  app.get('/ping', (_req, res) => {
    res.status(200).send('DnDManager Backend is running');
  });

  const { controllers: k, access, authChain } = c;
  app.use('/api/auth', createAuthRouter(k.auth, authenticate));
  app.use('/api/rulesystems', createRuleSystemsRouter(k.ruleSet, authChain));

  app.use('/api/campaigns/:campaignId/sessions', createCampaignSessionsRouter(k.session, access, authChain));
  app.use('/api/campaigns/:campaignId/characters', createCampaignCharactersRouter(k.character, access, authChain));
  app.use('/api/campaigns/:campaignId/ruleset', createCampaignRuleSetRouter(k.ruleSet, access, authChain));
  app.use('/api/campaigns', createCampaignRouter(k.campaign, access, authChain));

  app.use('/api/characters', createCharacterRouter(k.character, authChain));

  app.use('/api/sessions/:sessionId/events', createSessionEventsRouter(k.event, access, authChain));
  app.use('/api/sessions/:sessionId/logs', createSessionLogRouter(k.sessionLog, access, authChain));
  app.use('/api/sessions/:sessionId', createNpcDialogueRouter(k.npcDialogue, access, authChain));
  app.use('/api/sessions', createSessionRouter(k.session, access, authChain));

  if (process.env.DEMO_AUTH === 'true') app.use('/api/demo', createDemoRouter(k.npcDialogue));

  app.use(errorHandler);
  return app;
}
