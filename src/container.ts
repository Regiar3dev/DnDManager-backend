import admin from './config/firebase.config';
import { MongoUserRepository } from './modules/auth/user.repository';
import { AuthService } from './modules/auth/auth.service';
import { DemoAuthService, isDemoAuth } from './modules/auth/demoAuth.service';
import { AuthController } from './modules/auth/auth.controller';
import { MongoCampaignRepository } from './modules/campaign/campaign.repository';
import { CampaignService } from './modules/campaign/campaign.service';
import { CampaignController } from './modules/campaign/campaign.controller';
import { MongoCharacterRepository } from './modules/character/character.repository';
import { CharacterService } from './modules/character/character.service';
import { CharacterController } from './modules/character/character.controller';
import { MongoSessionRepository } from './modules/session/session.repository';
import { SessionService } from './modules/session/session.service';
import { SessionController } from './modules/session/session.controller';
import { MongoSessionLogRepository } from './modules/session-log/session-log.repository';
import { SessionLogService } from './modules/session-log/session-log.service';
import { SessionLogController } from './modules/session-log/session-log.controller';
import { MongoSessionEventRepository } from './modules/event/event.repository';
import { SessionEventService } from './modules/event/event.service';
import { SessionEventController } from './modules/event/event.controller';
import type { IEventPublisher } from './modules/event/event.publisher';
import type { EventResult } from './modules/event/event.types';
import { DamageEffect } from './modules/event/effects/DamageEffect';
import { HealingEffect } from './modules/event/effects/HealingEffect';
import { XpEffect } from './modules/event/effects/XpEffect';
import { LootEffect } from './modules/event/effects/LootEffect';
import { CustomEffect } from './modules/event/effects/CustomEffect';
import { MongoRuleSetRepository, MongoRuleSystemRepository } from './modules/ruleset/ruleset.repository';
import { RuleSetService } from './modules/ruleset/ruleset.service';
import { RuleSetController } from './modules/ruleset/ruleset.controller';
import { DnD5eApiClient } from './modules/ruleset/providers/DnD5eApiClient';
import { RuleSetProviderFactory } from './modules/ruleset/providers/RuleSetProviderFactory';
import { createDialogueGenerator } from './modules/npc-dialogue/dialogueGeneratorFactory';
import { NpcDialogueService } from './modules/npc-dialogue/npc-dialogue.service';
import { NpcDialogueController } from './modules/npc-dialogue/npc-dialogue.controller';
import { createCampaignAccess } from './shared/middleware/campaignAccess.middleware';
import { authenticate, createUserContext } from './shared/middleware/auth.middleware';
import type { SocketSecurity } from './modules/event/event.publisher';

// El publicador en tiempo real se crea después del servidor HTTP: se enchufa con setDelegate.
class DelegatingEventPublisher implements IEventPublisher {
  private delegate: IEventPublisher | null = null;
  setDelegate(delegate: IEventPublisher) {
    this.delegate = delegate;
  }
  publish(sessionId: string, notification: EventResult) {
    this.delegate?.publish(sessionId, notification);
  }
}

// Raíz de composición: único lugar donde se conectan las implementaciones con las interfaces.
export function createContainer() {
  // Repositorios (la capa que oculta el motor de persistencia)
  const users = new MongoUserRepository();
  const campaigns = new MongoCampaignRepository();
  const characters = new MongoCharacterRepository();
  const sessions = new MongoSessionRepository();
  const logs = new MongoSessionLogRepository();
  const events = new MongoSessionEventRepository();
  const ruleSets = new MongoRuleSetRepository();
  const ruleSystems = new MongoRuleSystemRepository();

  // RuleSet: Strategy + Decorator + Factory
  const ruleSetService = new RuleSetService(ruleSets, ruleSystems, new RuleSetProviderFactory(new DnD5eApiClient()));

  const sessionLogService = new SessionLogService(logs);
  const sessionService = new SessionService(sessions, campaigns, users);
  const characterService = new CharacterService(characters, ruleSetService);

  const publisher = new DelegatingEventPublisher();
  const eventService = new SessionEventService(
    events,
    sessions,
    characters,
    {
      damage: new DamageEffect(),
      healing: new HealingEffect(),
      xp: new XpEffect(),
      loot: new LootEffect(ruleSetService),
      custom: new CustomEffect(),
    },
    sessionLogService,
    publisher
  );

  // Eliminar una campaña elimina también sus datos dependientes.
  const sessionCascade = {
    async deleteByCampaign(campaignId: string) {
      const ids = (await sessions.findByCampaign(campaignId)).map((s) => s._id);
      await Promise.all([events.deleteBySessions(ids), logs.deleteBySessions(ids)]);
      await sessions.deleteByCampaign(campaignId);
    },
  };
  const campaignService = new CampaignService(
    campaigns,
    users,
    {
      sessionIds: async (id) => (await sessions.findByCampaign(id)).map((s) => s._id),
      characterIds: async (id) => (await characters.findByCampaign(id)).map((c) => c._id),
    },
    ruleSetService,
    [sessionCascade, characters, ruleSetService]
  );

  const npcDialogueService = new NpcDialogueService(
    createDialogueGenerator(),
    sessions,
    campaigns,
    sessionLogService,
    async (campaignId) => (await ruleSetService.getRuleSystemSummary(campaignId))?.name ?? 'D&D 5e'
  );

  const access = createCampaignAccess(campaigns, sessions);
  const authChain = [authenticate, createUserContext(users)];

  const socketSecurity: SocketSecurity = {
    async authenticate(token) {
      const uid = isDemoAuth() ? DemoAuthService.verify(token).uid : (await admin.auth().verifyIdToken(token)).uid;
      return users.findByExternalId(uid);
    },
    async canJoin(user, sessionId) {
      const session = await sessions.findById(sessionId);
      const campaign = session ? await campaigns.findById(session.campaign) : null;
      return !!campaign && (campaign.DM === user._id || campaign.players.includes(user._id));
    },
  };

  return {
    repositories: { users, campaigns, characters, sessions, logs, events, ruleSets, ruleSystems },
    services: { ruleSetService, sessionLogService, sessionService, characterService, campaignService, eventService, npcDialogueService },
    controllers: {
      auth: new AuthController(new AuthService(users), new DemoAuthService(users)),
      campaign: new CampaignController(campaignService),
      character: new CharacterController(characterService),
      session: new SessionController(sessionService),
      sessionLog: new SessionLogController(sessionLogService),
      event: new SessionEventController(eventService),
      ruleSet: new RuleSetController(ruleSetService),
      npcDialogue: new NpcDialogueController(npcDialogueService),
    },
    access,
    authChain,
    publisher,
    socketSecurity,
  };
}

export type Container = ReturnType<typeof createContainer>;
