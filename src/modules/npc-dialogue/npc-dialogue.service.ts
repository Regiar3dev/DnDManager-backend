import type { IDialogueGenerator, DialogueContext, NpcParams } from './IDialogueGenerator';
import type { ISessionRepository } from '../session/session.repository';
import type { ICampaignRepository } from '../campaign/campaign.repository';
import type { SessionLogService } from '../session-log/session-log.service';
import type { Session } from '../session/session.types';
import { ConflictError, NotFoundError } from '../../shared/errors';

export interface SavedDialogue {
  _id: string;
  race: string;
  npcClass: string;
  state: string;
  idea: string;
  text: string;
  createdAt: string;
}

const KIND = 'npc_dialogue';

export class NpcDialogueService {
  constructor(
    private readonly generator: IDialogueGenerator,
    private readonly sessions: ISessionRepository,
    private readonly campaigns: ICampaignRepository,
    private readonly logs: SessionLogService,
    private readonly ruleSystemName: (campaignId: string) => Promise<string>
  ) {}

  async generateDialogue(sessionId: string, params: NpcParams): Promise<string> {
    const session = await this.sessions.findById(sessionId);
    if (!session) throw new NotFoundError('La sesión no existe');
    if (session.status !== 'ongoing') throw new ConflictError('La sesión debe estar en curso para generar un diálogo');
    return this.generator.generate(await this.buildContext(session), params);
  }

  // El diálogo no se persiste al generarlo: solo se guarda si el DM lo registra como entrada general.
  async saveToLog(sessionId: string, text: string, params: NpcParams) {
    return this.logs.addSessionLog(sessionId, 'general', text, [], { kind: KIND, ...params });
  }

  async getSavedDialogues(sessionId: string): Promise<SavedDialogue[]> {
    const entries = await this.logs.getSessionLogs(sessionId, 'general');
    return entries
      .filter((e) => e.metadata?.kind === KIND)
      .map((e) => ({
        _id: e._id,
        race: String(e.metadata?.race ?? ''),
        npcClass: String(e.metadata?.npcClass ?? ''),
        state: String(e.metadata?.state ?? ''),
        idea: String(e.metadata?.idea ?? ''),
        text: e.message,
        createdAt: e.createdAt,
      }))
      .reverse();
  }

  private async buildContext(session: Session): Promise<DialogueContext> {
    const campaign = await this.campaigns.findById(session.campaign);
    return {
      campaignName: campaign?.name ?? 'Sin nombre',
      ruleSystem: await this.ruleSystemName(session.campaign),
      sessionSummary: [session.title, session.description].filter(Boolean).join(': '),
    };
  }
}
