import { Request, Response } from 'express';
import NpcDialogueService from '../services/NpcDialogue.service';
import { SessionRuleError } from '../services/SessionPlanning.service';
import { DialogueServiceError } from '../services/dialogue/IDialogueGenerator';
import { DialogueFailureSwitch } from '../services/dialogue/DialogueFailureSwitch';

const service = new NpcDialogueService();

export default class NpcDialogueController {
  static async generate(req: Request, res: Response) {
    try {
      const text = await service.generateDialogue(req.params.sessionId!, req.body);
      res.status(200).json({ text });
    } catch (error) {
      if (error instanceof SessionRuleError) return res.status(error.status).json({ error: error.message });
      if (error instanceof DialogueServiceError) return res.status(503).json({ error: error.message });
      console.error('Error generando diálogo:', error);
      res.status(500).json({ error: 'Error interno' });
    }
  }

  static async save(req: Request, res: Response) {
    try {
      const { text, ...params } = req.body;
      const entry = await service.saveToLog(req.params.sessionId!, req.user._id, params, text);
      res.status(201).json(entry);
    } catch (error) {
      console.error('Error guardando diálogo:', error);
      res.status(500).json({ error: 'Error interno' });
    }
  }

  static async list(req: Request, res: Response) {
    try {
      res.status(200).json(await service.getSavedDialogues(req.params.sessionId!));
    } catch (error) {
      console.error('Error listando diálogos:', error);
      res.status(500).json({ error: 'Error interno' });
    }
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
