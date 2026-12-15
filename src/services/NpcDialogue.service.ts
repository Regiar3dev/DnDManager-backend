import { Campaign, Session, SessionLog } from '../models';
import type { ISession } from '../models/Session.model';
import { createDialogueGenerator } from './dialogue';
import { DialogueContext, IDialogueGenerator, NpcParams } from './dialogue/IDialogueGenerator';
import { SessionRuleError } from './SessionPlanning.service';

export default class NpcDialogueService {
    // El generador queda detrás de una interfaz: el servicio solo pide un texto.
    constructor(private readonly generator: IDialogueGenerator = createDialogueGenerator()) {}

    async generateDialogue(sessionId: string, params: NpcParams): Promise<string> {
        const session = await Session.findById(sessionId);
        if (!session) throw new SessionRuleError('Session not found', 404);
        if (session.status !== 'ongoing') {
            throw new SessionRuleError('La sesión debe estar en curso para generar un diálogo');
        }

        const context = await this.buildContext(session);
        return this.generator.generate(context, params);
    }

    // El diálogo no se persiste al generarlo: solo se guarda si el DM lo registra.
    async saveToLog(sessionId: string, userId: string, params: NpcParams, text: string) {
        return SessionLog.create({
            session: sessionId,
            race: params.race,
            npcClass: params.npcClass,
            state: params.state,
            idea: params.idea,
            text,
            createdBy: userId,
        });
    }

    async getSavedDialogues(sessionId: string) {
        return SessionLog.find({ session: sessionId }).sort({ createdAt: -1 });
    }

    private async buildContext(session: ISession): Promise<DialogueContext> {
        const campaign = await Campaign.findById(session.campaign);
        return {
            campaignName: campaign?.name ?? 'Sin nombre',
            // La campaña todavía no tiene un sistema de reglas asignado: se usa D&D 5e
            ruleSystem: 'D&D 5e',
            sessionSummary: [session.title, session.description].filter(Boolean).join(': '),
        };
    }
}
