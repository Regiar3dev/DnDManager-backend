import { Request, Response } from 'express';
import { Campaign, Session, SessionLog } from '../models';
import { createDialogueGenerator } from '../services/dialogue';
import { DialogueServiceError } from '../services/dialogue/IDialogueGenerator';
import { DialogueFailureSwitch } from '../services/dialogue/DialogueFailureSwitch';

const generator = createDialogueGenerator();

export default class NpcDialogueController {
  static async generate(req: Request, res: Response) {
    const session = await Session.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    if (session.status !== 'ongoing') {
      return res.status(409).json({ error: 'La sesión debe estar en curso para generar un diálogo' });
    }

    const campaign = await Campaign.findById(session.campaign);
    try {
      const text = await generator.generate({ ...req.body, campaignName: campaign?.name });
      res.status(200).json({ text });
    } catch (error) {
      if (error instanceof DialogueServiceError) return res.status(503).json({ error: error.message });
      console.error('Error generando diálogo:', error);
      res.status(500).json({ error: 'Error interno' });
    }
  }

  static async save(req: Request, res: Response) {
    const { race, npcClass, state, idea, text } = req.body;
    const entry = await SessionLog.create({
      session: req.params.sessionId!,
      race, npcClass, state, idea, text,
      createdBy: req.user._id,
    });
    res.status(201).json(entry);
  }

  static async list(req: Request, res: Response) {
    const entries = await SessionLog.find({ session: req.params.sessionId! }).sort({ createdAt: -1 });
    res.status(200).json(entries);
  }

  // Solo para la demo: simula la caída del servicio de IA.
  static getFailureSwitch(_req: Request, res: Response) {
    res.json({ enabled: DialogueFailureSwitch.get() });
  }

  static setFailureSwitch(req: Request, res: Response) {
    DialogueFailureSwitch.set(Boolean(req.body.enabled));
    res.json({ enabled: DialogueFailureSwitch.get() });
  }
}
